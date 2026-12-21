// ============================================================
// studio.js — Creator Studio (studio.html), khusus role creator
// GET/POST/PATCH/DELETE /api/studio/media
// ============================================================

// ---------- Route guard (dijalankan sebelum halaman dipakai) ----------
// Tanpa login atau role bukan creator -> dialihkan ke halaman login.
if (!Session.isLoggedIn) {
  setFlash('Silakan login sebagai creator untuk membuka Creator Studio.', 'error');
  window.location.replace('login.html');
} else if (Session.role !== 'creator') {
  setFlash('Creator Studio hanya untuk akun creator. Silakan login dengan akun creator.', 'error');
  window.location.replace('login.html');
}

let editingId = null;      // null = mode tambah, angka = mode edit
let studioPage = 1;

// ---------- Daftar konten ----------
async function loadStudioMedia() {
  const tbody = $('#studio-rows');
  $('#studio-loading').classList.remove('hidden');
  $('#studio-error').classList.add('hidden');
  tbody.innerHTML = '';
  $('#studio-pagination').innerHTML = '';

  try {
    const result = await apiFetch(`/studio/media?page=${studioPage}&per_page=10`);
    renderRows(result.data);
    renderStudioPagination(result.meta);
  } catch (error) {
    if (error.status === 401) return; // sudah diarahkan ke login oleh apiFetch
    $('#studio-error').textContent = `Gagal memuat konten: ${errorMessage(error)}`;
    $('#studio-error').classList.remove('hidden');
  } finally {
    $('#studio-loading').classList.add('hidden');
  }
}

function renderRows(items) {
  const tbody = $('#studio-rows');
  if (!items.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty">Belum ada konten.</td></tr>';
    return;
  }

  tbody.innerHTML = items
    .map((m) => {
      const cover = m.thumbnail_url || m.poster_url;
      return `
      <tr>
        <td>${cover ? `<img class="thumb" src="${escapeHTML(cover)}" alt="">` : '-'}</td>
        <td>
          <strong>${escapeHTML(m.title)}</strong>
          ${m.thumbnail_url ? `<br><a class="file-link" href="${escapeHTML(m.thumbnail_url)}" target="_blank" rel="noopener">Lihat file</a>` : ''}
        </td>
        <td><span class="type-badge static ${m.type}">${escapeHTML(m.type)}</span></td>
        <td>${m.rating ?? '-'}</td>
        <td class="actions">
          <button class="btn btn-small btn-ghost edit-btn" data-id="${m.id}">Ubah</button>
          <button class="btn btn-small btn-danger delete-btn" data-id="${m.id}" data-title="${escapeHTML(m.title)}">Hapus</button>
        </td>
      </tr>`;
    })
    .join('');
}

function renderStudioPagination(meta) {
  if (!meta || meta.last_page <= 1) return;
  $('#studio-pagination').innerHTML = `
    <button class="btn btn-ghost" data-page="${meta.current_page - 1}" ${meta.current_page === 1 ? 'disabled' : ''}>‹</button>
    <span>${meta.current_page} / ${meta.last_page}</span>
    <button class="btn btn-ghost" data-page="${meta.current_page + 1}" ${meta.current_page === meta.last_page ? 'disabled' : ''}>›</button>`;
}

// ---------- Form tambah / ubah (FormData) ----------
// Ambil input berdasarkan atribut name. Sengaja tidak memakai form.elements.length,
// karena "length" di sana berarti JUMLAH elemen form, bukan input bernama length.
const field = (form, name) => form.querySelector(`[name="${name}"]`);

function buildFormData(form) {
  const fd = new FormData();
  ['title', 'type', 'length', 'rating', 'poster_url'].forEach((name) => {
    fd.append(name, field(form, name).value.trim());
  });

  // genres dikirim sebagai array: genres[]=Action&genres[]=Drama
  field(form, 'genres').value
    .split(',')
    .map((g) => g.trim())
    .filter(Boolean)
    .forEach((g) => fd.append('genres[]', g));

  const file = field(form, 'thumbnail').files[0];
  if (file) fd.append('thumbnail', file); // opsional saat ubah: file lama dipertahankan

  // Update + file: PHP tidak mem-parsing multipart pada PATCH,
  // jadi kirim POST dengan _method=PATCH (method spoofing Laravel)
  if (editingId) fd.append('_method', 'PATCH');

  return fd;
}

async function submitMedia(event) {
  event.preventDefault();
  const form = event.target;
  clearFieldErrors(form);

  const button = $('#save-btn');
  setLoading(button, true, editingId ? 'Menyimpan perubahan...' : 'Mengunggah...');

  try {
    const endpoint = editingId ? `/studio/media/${editingId}` : '/studio/media';
    const result = await apiFetch(endpoint, { method: 'POST', body: buildFormData(form) });

    showAlert(editingId ? `"${result.data.title}" berhasil diubah.` : `"${result.data.title}" berhasil ditambahkan.`);
    resetForm();
    loadStudioMedia();
  } catch (error) {
    if (error.status === 422) showFieldErrors(form, error.errors);
    else if (error.status !== 401) showAlert(errorMessage(error), 'error');
  } finally {
    setLoading(button, false);
  }
}

async function startEdit(id, button) {
  setLoading(button, true, '...');
  try {
    const { data } = await apiFetch(`/studio/media/${id}`);
    const form = $('#media-form');
    editingId = data.id;

    field(form, 'title').value = data.title;
    field(form, 'type').value = data.type;
    field(form, 'length').value = data.length ?? '';
    field(form, 'rating').value = data.rating ?? '';
    field(form, 'genres').value = (data.genres || []).join(', ');
    field(form, 'poster_url').value = data.poster_url ?? '';
    field(form, 'thumbnail').value = '';
    clearFieldErrors(form);

    showPreview(data.thumbnail_url || data.poster_url);
    $('#form-title').textContent = `Ubah: ${data.title}`;
    $('#save-btn').textContent = 'Simpan Perubahan';
    $('#cancel-edit').classList.remove('hidden');
    $('#thumb-hint').textContent = 'Kosongkan jika tidak ingin mengganti thumbnail.';
    form.scrollIntoView({ behavior: 'smooth' });
  } catch (error) {
    if (error.status !== 401) showAlert(errorMessage(error), 'error');
  } finally {
    setLoading(button, false);
  }
}

function resetForm() {
  editingId = null;
  const form = $('#media-form');
  form.reset();
  clearFieldErrors(form);
  showPreview(null);
  $('#form-title').textContent = 'Tambah Konten';
  $('#save-btn').textContent = 'Simpan';
  $('#cancel-edit').classList.add('hidden');
  $('#thumb-hint').textContent = 'JPG, PNG, atau WEBP, maksimal 2 MB.';
}

function showPreview(src) {
  const img = $('#thumb-preview');
  if (src) {
    img.src = src;
    img.classList.remove('hidden');
  } else {
    img.removeAttribute('src');
    img.classList.add('hidden');
  }
}

// ---------- Hapus ----------
async function deleteMedia(id, title, button) {
  if (!confirm(`Hapus "${title}"? Tindakan ini tidak bisa dibatalkan.`)) return;

  setLoading(button, true, 'Menghapus...');
  try {
    await apiFetch(`/studio/media/${id}`, { method: 'DELETE' });
    showAlert(`"${title}" berhasil dihapus.`);
    if (editingId === Number(id)) resetForm();
    loadStudioMedia();
  } catch (error) {
    if (error.status !== 401) showAlert(errorMessage(error), 'error');
    setLoading(button, false);
  }
}

// ---------- Inisialisasi ----------
document.addEventListener('DOMContentLoaded', async () => {
  if (Session.role !== 'creator') return; // sedang dialihkan oleh route guard

  // Verifikasi role ke server: role di localStorage bisa saja diubah manual
  try {
    const { user } = await apiFetch('/auth/me');
    if (user.role !== 'creator') {
      Session.clear();
      setFlash('Creator Studio hanya untuk akun creator.', 'error');
      window.location.replace('login.html');
      return;
    }
  } catch (error) {
    if (error.status !== 401) showAlert(errorMessage(error), 'error');
    return;
  }

  $('#media-form').addEventListener('submit', submitMedia);
  $('#cancel-edit').addEventListener('click', resetForm);

  field($('#media-form'), 'thumbnail').addEventListener('change', (event) => {
    const file = event.target.files[0];
    showPreview(file ? URL.createObjectURL(file) : null);
  });

  $('#studio-rows').addEventListener('click', (event) => {
    const edit = event.target.closest('.edit-btn');
    const del = event.target.closest('.delete-btn');
    if (edit) startEdit(edit.dataset.id, edit);
    if (del) deleteMedia(del.dataset.id, del.dataset.title, del);
  });

  $('#studio-pagination').addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-page]');
    if (!btn) return;
    studioPage = Number(btn.dataset.page);
    loadStudioMedia();
  });

  loadStudioMedia();
});
