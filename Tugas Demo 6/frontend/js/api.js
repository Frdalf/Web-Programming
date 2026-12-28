// ============================================================
// api.js — dipakai SEMUA halaman
// Isi: apiFetch, pengelolaan sesi (token & role), helper UI, navbar
// ============================================================

// ---------- Sesi (localStorage) ----------
const Session = {
  get token() { return localStorage.getItem('token'); },
  get user() {
    try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
  },
  get role() { return localStorage.getItem('userRole'); },
  get isLoggedIn() { return Boolean(this.token); },

  // Respons auth TIDAK dibungkus "data": { message, user, token }
  save(result) {
    localStorage.setItem('token', result.token);
    localStorage.setItem('userRole', result.user.role);
    localStorage.setItem('user', JSON.stringify(result.user));
  },

  clear() {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    localStorage.removeItem('user');
  },
};

// ---------- Pesan antar-halaman (dibaca sekali lalu dihapus) ----------
function setFlash(text, type = 'info') {
  sessionStorage.setItem('flash', JSON.stringify({ text, type }));
}

function popFlash() {
  const raw = sessionStorage.getItem('flash');
  sessionStorage.removeItem('flash');
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
}

// ---------- apiFetch: pembungkus SEMUA request ke backend ----------
async function apiFetch(endpoint, options = {}) {
  const headers = { Accept: 'application/json', ...options.headers };

  // FormData: JANGAN set Content-Type, browser yang mengisi boundary-nya
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (Session.token) {
    headers.Authorization = `Bearer ${Session.token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers });
  } catch {
    // Server mati / CORS / tidak ada koneksi
    const error = new Error('Tidak bisa terhubung ke server. Pastikan backend berjalan.');
    error.status = 0;
    throw error;
  }

  const data = await response.json().catch(() => null);

  // 401 di luar login = token kedaluwarsa, tidak valid, dihapus, atau belum login
  if (response.status === 401) {
    handleExpiredSession();
  }

  if (!response.ok) {
    const error = new Error(data?.message || `Request gagal (${response.status})`);
    error.status = response.status;
    error.errors = data?.errors || {};
    throw error;
  }

  return data;
}

// Penanganan 401 secara global: hapus sesi, kembali ke login dengan pesan jelas
function handleExpiredSession() {
  Session.clear();
  setFlash('Sesi Anda berakhir atau belum login. Silakan login kembali.', 'error');
  window.location.href = 'login.html';
}

// Pesan yang jelas untuk error umum, termasuk 403 (tanpa membuat halaman crash)
function errorMessage(error) {
  if (error.status === 403) return 'Akses ditolak: akun Anda tidak memiliki izin untuk aksi ini.';
  if (error.status === 404) return 'Data tidak ditemukan (mungkin sudah dihapus).';
  return error.message;
}

// ---------- Helper UI ----------
const $ = (selector) => document.querySelector(selector);

// Escape teks dari API sebelum masuk innerHTML (mencegah XSS)
function escapeHTML(value) {
  const div = document.createElement('div');
  div.textContent = value ?? '';
  return div.innerHTML;
}

function coverOf(media) {
  // Thumbnail hasil upload diutamakan, lalu poster dari Kitsu
  return media.thumbnail_url || media.poster_url;
}

function showAlert(text, type = 'success') {
  const el = $('#alert');
  if (!el) return;
  el.textContent = text;
  el.className = `alert ${type}`;
  clearTimeout(showAlert.timer);
  showAlert.timer = setTimeout(() => el.classList.add('hidden'), 5000);
}

// Error validasi 422 tampil per field: <small class="field-error" data-field="title">
function clearFieldErrors(form) {
  form.querySelectorAll('.field-error').forEach((el) => (el.textContent = ''));
  form.querySelectorAll('.invalid').forEach((el) => el.classList.remove('invalid'));
}

function showFieldErrors(form, errors) {
  Object.entries(errors).forEach(([field, messages]) => {
    const name = field.split('.')[0]; // "genres.0" -> "genres"
    const slot = form.querySelector(`.field-error[data-field="${name}"]`);
    if (slot) slot.textContent = messages[0];
    form.querySelector(`[name="${name}"]`)?.classList.add('invalid');
  });
}

// Tombol submit: loading + nonaktif selama request berjalan
function setLoading(button, isLoading, loadingText = 'Memproses...') {
  if (isLoading) {
    button.dataset.label = button.textContent;
    button.textContent = loadingText;
    button.disabled = true;
  } else {
    button.textContent = button.dataset.label || button.textContent;
    button.disabled = false;
  }
}

// ---------- Navbar (menu menyesuaikan role) ----------
function renderNav() {
  const nav = $('#nav');
  if (!nav) return;

  const user = Session.user;
  let links = '<a href="index.html">Beranda</a>';

  if (Session.isLoggedIn) links += '<a href="collection.html">Koleksi Saya</a>';

  // Creator Studio hanya DITAMPILKAN untuk role creator (kosmetik/UX).
  // Proteksi sesungguhnya tetap di backend: middleware role:creator.
  if (Session.role === 'creator') {
    links += '<a href="studio.html" id="nav-studio">Creator Studio</a>';
  }

  if (Session.isLoggedIn && user) {
    links += `
      <span class="nav-user">${escapeHTML(user.name)} <span class="role-badge">${escapeHTML(user.role)}</span></span>
      <button id="logout-btn" class="btn btn-ghost">Logout</button>`;
  } else {
    links += '<a href="login.html">Login</a><a href="register.html" class="btn btn-primary">Daftar</a>';
  }

  nav.innerHTML = links;
  $('#logout-btn')?.addEventListener('click', logout);
}

// ---------- Logout ----------
async function logout() {
  const btn = $('#logout-btn');
  if (btn) setLoading(btn, true, 'Keluar...');

  try {
    // Panggil endpoint agar token masuk blacklist di server
    await apiFetch('/auth/logout', { method: 'POST' });
  } catch {
    // tetap lanjut: token di client tetap dihapus
  } finally {
    Session.clear();
    setFlash('Anda berhasil logout.', 'success');
    window.location.href = 'login.html';
  }
}

// Tampilkan pesan flash (jika ada) saat halaman dibuka
document.addEventListener('DOMContentLoaded', () => {
  renderNav();
  const flash = popFlash();
  if (flash) showAlert(flash.text, flash.type);
});
