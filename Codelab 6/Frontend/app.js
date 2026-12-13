// ============================================================
// 1. KONFIGURASI TERPUSAT
//    Satu-satunya tempat alamat API ditulis. Saat deploy,
//    cukup ganti nilai ini.
// ============================================================
const API_BASE_URL = 'http://127.0.0.1:8000/api';

// ============================================================
// 2. apiFetch — pembungkus SEMUA request ke backend
//    (base URL, token, cek response.ok, parse JSON)
// ============================================================
async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem('token');

  const headers = {
    Accept: 'application/json',
    ...options.headers,
  };

  // Jangan set Content-Type untuk FormData (browser yang isi boundary)
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  // Respons bisa kosong / bukan JSON, jadi parse dengan aman
  const data = await response.json().catch(() => null);

  // 401 di luar login = sesi tidak valid lagi
  if (response.status === 401) {
    handleExpiredSession();
  }

  if (!response.ok) {
    const error = new Error(data?.message || `Request gagal (${response.status})`);
    error.status = response.status;
    error.errors = data?.errors || {}; // error validasi 422 per field
    throw error;
  }

  return data;
}

// ============================================================
// Helper UI
// ============================================================
const $ = (id) => document.getElementById(id);

function showMessage(text, type = 'success') {
  const el = $('global-message');
  el.textContent = text;
  el.className = `message ${type}`;
  clearTimeout(showMessage.timer);
  showMessage.timer = setTimeout(() => el.classList.add('hidden'), 4000);
}

// Escape teks dari API sebelum masuk innerHTML (cegah XSS)
function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

function clearFieldErrors() {
  document.querySelectorAll('.field-error').forEach((el) => (el.textContent = ''));
  document.querySelectorAll('#book-form input').forEach((el) => el.classList.remove('invalid'));
}

function showFieldErrors(errors) {
  Object.entries(errors).forEach(([field, messages]) => {
    const el = document.querySelector(`.field-error[data-field="${field}"]`);
    if (el) el.textContent = messages[0];
    $(field)?.classList.add('invalid');
  });
}

// ============================================================
// 3. GET /api/books — tampilkan katalog + loading state
// ============================================================
async function getBooks() {
  const list = $('book-list');
  $('loading').classList.remove('hidden');
  $('list-error').classList.add('hidden');
  list.innerHTML = '';

  try {
    const result = await apiFetch('/books');
    renderBooks(result.data);
  } catch (error) {
    $('list-error').textContent =
      error.message === 'Failed to fetch'
        ? 'Tidak bisa terhubung ke server. Pastikan backend berjalan (php artisan serve).'
        : `Gagal memuat buku: ${error.message}`;
    $('list-error').classList.remove('hidden');
  } finally {
    $('loading').classList.add('hidden');
  }
}

function renderBooks(books) {
  const list = $('book-list');

  if (!books.length) {
    list.innerHTML = '<li class="empty">Belum ada buku.</li>';
    return;
  }

  list.innerHTML = books
    .map(
      (book) => `
      <li>
        <div>
          <strong>${escapeHTML(book.title)}</strong>
          <span class="author">— ${escapeHTML(book.author)}</span>
          <span class="badge ${book.is_available ? 'ok' : 'no'}">
            ${book.is_available ? 'Tersedia' : 'Dipinjam'}
          </span>
        </div>
        <button class="delete-btn" data-id="${book.id}" data-title="${escapeHTML(book.title)}">Hapus</button>
      </li>`
    )
    .join('');
}

// ============================================================
// 4. POST /api/books — tambah buku, tangani 201 & 422
// ============================================================
async function submitBook(event) {
  event.preventDefault();
  clearFieldErrors();

  const btn = $('submit-btn');
  btn.disabled = true; // cegah double-submit
  btn.textContent = 'Menyimpan...';

  const payload = {
    title: $('title').value.trim(),
    author: $('author').value.trim(),
  };

  try {
    await apiFetch('/books', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    showMessage('Buku berhasil ditambahkan.');
    $('book-form').reset();
    getBooks(); // langsung muncul tanpa reload manual
  } catch (error) {
    if (error.status === 422) {
      showFieldErrors(error.errors);
    } else if (error.status === 403) {
      showMessage('Akses ditolak: hanya admin yang boleh menambah buku.', 'error');
    } else if (error.status !== 401) {
      showMessage(`Gagal menyimpan: ${error.message}`, 'error');
    }
  } finally {
    btn.disabled = false;
    btn.textContent = 'Simpan';
  }
}

// ============================================================
// 5. DELETE /api/books/{id} — dengan konfirmasi
// ============================================================
async function deleteBook(id, title, btn) {
  // Dibatalkan -> tidak ada request terkirim sama sekali
  if (!confirm(`Hapus buku "${title}"?`)) return;

  btn.disabled = true;
  btn.textContent = 'Menghapus...';

  try {
    await apiFetch(`/books/${id}`, { method: 'DELETE' });
    showMessage('Buku berhasil dihapus.');
    getBooks();
  } catch (error) {
    if (error.status === 404) {
      showMessage('Buku sudah tidak ada.', 'error');
      getBooks();
    } else if (error.status === 403) {
      showMessage('Akses ditolak: hanya admin yang boleh menghapus buku.', 'error');
    } else if (error.status !== 401) {
      showMessage(`Gagal menghapus: ${error.message}`, 'error');
    }
    btn.disabled = false;
    btn.textContent = 'Hapus';
  }
}

// ============================================================
// 6. Login / logout admin (agar token tidak perlu disalin manual)
// ============================================================
async function login(event) {
  event.preventDefault();
  const btn = $('login-btn');
  btn.disabled = true;

  try {
    // fetch manual, bukan apiFetch: saat login belum ada token,
    // dan 401 di sini artinya password salah, bukan sesi habis
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        email: $('login-email').value,
        password: $('login-password').value,
      }),
    });
    const result = await response.json();

    if (!response.ok) {
      showMessage(result.message || 'Login gagal', 'error');
      return;
    }

    // Respons auth TIDAK dibungkus "data": ambil result.token
    localStorage.setItem('token', result.token);
    localStorage.setItem('userName', result.user.name);
    localStorage.setItem('userRole', result.user.role);
    updateAuthUI();
    showMessage(`Login sebagai ${result.user.role}.`);
  } catch {
    showMessage('Tidak bisa terhubung ke server.', 'error');
  } finally {
    btn.disabled = false;
  }
}

async function logout() {
  try {
    await apiFetch('/auth/logout', { method: 'POST' });
  } catch {
    // tetap lanjut hapus token di client
  } finally {
    clearSession();
    showMessage('Berhasil logout.');
  }
}

function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('userName');
  localStorage.removeItem('userRole');
  updateAuthUI();
}

function handleExpiredSession() {
  clearSession();
  showMessage('Sesi berakhir atau token tidak valid. Silakan login kembali.', 'error');
}

function updateAuthUI() {
  const loggedIn = Boolean(localStorage.getItem('token'));
  $('login-form').classList.toggle('hidden', loggedIn);
  $('user-info').classList.toggle('hidden', !loggedIn);
  $('user-name').textContent = loggedIn
    ? `${localStorage.getItem('userName')} (${localStorage.getItem('userRole')})`
    : '';
}

// ============================================================
// Event listener
// ============================================================
$('book-form').addEventListener('submit', submitBook);
$('login-form').addEventListener('submit', login);
$('logout-btn').addEventListener('click', logout);

// Event delegation: satu listener untuk semua tombol hapus
$('book-list').addEventListener('click', (event) => {
  const btn = event.target.closest('.delete-btn');
  if (btn) deleteBook(btn.dataset.id, btn.dataset.title, btn);
});

updateAuthUI();
getBooks();
