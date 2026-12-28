// ============================================================
// collection.js — Koleksi Saya (collection.html), semua role yang login
// GET   /api/users/{id}/collection?status=...
// PATCH /api/users/{id}/collection/{media}  body: { status }
// DELETE /api/users/{id}/collection/{media}
// ============================================================

// Route guard: wajib login
if (!Session.isLoggedIn || !Session.user) {
  setFlash('Silakan login untuk melihat koleksi Anda.', 'error');
  window.location.replace('login.html');
}

const STATUS_LABELS = {
  PLANNED: 'Direncanakan',
  IN_PROGRESS: 'Sedang berjalan',
  COMPLETED: 'Selesai',
};

const collectionUrl = `/users/${Session.user?.id}/collection`;
let loadId = 0; // hanya respons dari permintaan terakhir yang ditampilkan

function statusOptions(selected) {
  return Object.entries(STATUS_LABELS)
    .map(([value, label]) => `<option value="${value}" ${value === selected ? 'selected' : ''}>${label}</option>`)
    .join('');
}

async function loadCollection() {
  const id = ++loadId;
  const status = $('#status-filter').value;
  $('#loading').classList.remove('hidden');
  $('#list-error').classList.add('hidden');
  $('#collection-grid').innerHTML = '';

  try {
    const result = await apiFetch(collectionUrl + (status ? `?status=${status}` : ''));
    if (id === loadId) renderCollection(result.data, status);
  } catch (error) {
    if (id !== loadId || error.status === 401) return;
    $('#list-error').textContent = `Gagal memuat koleksi: ${errorMessage(error)}`;
    $('#list-error').classList.remove('hidden');
  } finally {
    if (id === loadId) $('#loading').classList.add('hidden');
  }
}

function renderCollection(items, status) {
  if (!items.length) {
    $('#collection-grid').innerHTML = status
      ? `<p class="empty">Tidak ada media berstatus "${STATUS_LABELS[status]}".</p>`
      : '<p class="empty">Koleksi masih kosong. <a href="index.html">Jelajahi katalog</a></p>';
    return;
  }

  $('#collection-grid').innerHTML = items
    .map((m) => {
      const cover = coverOf(m);
      return `
      <article class="media-card">
        <div class="cover">
          ${cover
            ? `<img src="${escapeHTML(cover)}" alt="${escapeHTML(m.title)}" loading="lazy">`
            : '<div class="no-cover">Tanpa gambar</div>'}
          <span class="type-badge ${m.type}">${escapeHTML(m.type)}</span>
        </div>
        <div class="media-body">
          <h3 title="${escapeHTML(m.title)}">${escapeHTML(m.title)}</h3>
          <p class="meta">⭐ ${m.rating ?? '-'} · ${escapeHTML(m.length_label)}</p>
          <select class="status-select" data-id="${m.id}" data-current="${m.status}" aria-label="Status koleksi">
            ${statusOptions(m.status)}
          </select>
          <button class="btn btn-small btn-danger remove-btn" data-id="${m.id}" data-title="${escapeHTML(m.title).replaceAll('"', '&quot;')}">Hapus</button>
        </div>
      </article>`;
    })
    .join('');
}

async function changeStatus(select) {
  select.disabled = true;
  try {
    await apiFetch(`${collectionUrl}/${select.dataset.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: select.value }),
    });
    select.dataset.current = select.value;
    showAlert('Status koleksi diperbarui.');
    // Saat filter aktif, media bisa jadi tidak cocok lagi dengan filternya
    if ($('#status-filter').value) loadCollection();
  } catch (error) {
    select.value = select.dataset.current; // gagal -> kembalikan pilihan lama
    if (error.status !== 401) showAlert(errorMessage(error), 'error');
  } finally {
    select.disabled = false;
  }
}

async function removeFromCollection(button) {
  const { id, title } = button.dataset;
  if (!confirm(`Hapus "${title}" dari koleksi Anda?`)) return;

  setLoading(button, true, 'Menghapus...');
  try {
    await apiFetch(`${collectionUrl}/${id}`, { method: 'DELETE' });
    showAlert(`"${title}" dihapus dari koleksi.`);
    loadCollection();
  } catch (error) {
    if (error.status !== 401) showAlert(errorMessage(error), 'error');
    setLoading(button, false);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (!Session.isLoggedIn || !Session.user) return;

  $('#status-filter').innerHTML = `<option value="">Semua koleksi</option>${statusOptions()}`;
  $('#status-filter').addEventListener('change', loadCollection);
  $('#collection-grid').addEventListener('change', (event) => {
    if (event.target.matches('.status-select')) changeStatus(event.target);
  });
  $('#collection-grid').addEventListener('click', (event) => {
    const btn = event.target.closest('.remove-btn');
    if (btn) removeFromCollection(btn);
  });

  loadCollection();
});
