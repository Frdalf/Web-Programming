// ============================================================
// home.js — halaman utama (index.html)
// GET /api/media (public) + pagination, pencarian, filter jenis
// POST /api/users/{id}/collection (protected, semua role)
// ============================================================

const state = { page: 1, search: '', type: '' };

async function loadMedia() {
  const grid = $('#media-grid');
  $('#loading').classList.remove('hidden');
  $('#list-error').classList.add('hidden');
  grid.innerHTML = '';
  $('#pagination').innerHTML = '';

  const params = new URLSearchParams({ page: state.page, per_page: 12 });
  if (state.search) params.set('search', state.search);
  if (state.type) params.set('type', state.type);

  try {
    const result = await apiFetch(`/media?${params}`);
    renderMedia(result.data);
    renderPagination(result.meta);
  } catch (error) {
    $('#list-error').textContent = `Gagal memuat konten: ${errorMessage(error)}`;
    $('#list-error').classList.remove('hidden');
  } finally {
    $('#loading').classList.add('hidden');
  }
}

function coverOf(media) {
  // Thumbnail hasil upload diutamakan, lalu poster dari Kitsu
  return media.thumbnail_url || media.poster_url;
}

function renderMedia(items) {
  const grid = $('#media-grid');

  if (!items.length) {
    grid.innerHTML = '<p class="empty">Konten tidak ditemukan.</p>';
    return;
  }

  grid.innerHTML = items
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
          <p class="genres">${(m.genres || []).slice(0, 3).map(escapeHTML).join(' · ') || '&nbsp;'}</p>
          <button class="btn btn-small collect-btn" data-id="${m.id}">+ Koleksi</button>
        </div>
      </article>`;
    })
    .join('');
}

function renderPagination(meta) {
  if (!meta || meta.last_page <= 1) return;
  $('#pagination').innerHTML = `
    <button class="btn btn-ghost" data-page="${meta.current_page - 1}" ${meta.current_page === 1 ? 'disabled' : ''}>‹ Sebelumnya</button>
    <span>Halaman ${meta.current_page} dari ${meta.last_page}</span>
    <button class="btn btn-ghost" data-page="${meta.current_page + 1}" ${meta.current_page === meta.last_page ? 'disabled' : ''}>Berikutnya ›</button>`;
}

// Aksi protected: tambah ke koleksi milik user yang sedang login
async function addToCollection(button) {
  const user = Session.user;
  const userId = user?.id ?? 0; // belum login -> request tanpa token -> 401 -> ke halaman login

  setLoading(button, true, 'Menyimpan...');
  try {
    await apiFetch(`/users/${userId}/collection`, {
      method: 'POST',
      body: JSON.stringify({ media_id: Number(button.dataset.id) }),
    });
    showAlert('Ditambahkan ke koleksi Anda.');
    button.textContent = '✓ Di koleksi';
    button.dataset.label = '✓ Di koleksi';
  } catch (error) {
    if (error.status === 409) showAlert('Konten ini sudah ada di koleksi Anda.', 'info');
    else if (error.status !== 401) showAlert(errorMessage(error), 'error');
  } finally {
    setLoading(button, false);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  $('#filter-form').addEventListener('submit', (event) => {
    event.preventDefault();
    state.search = $('#search').value.trim();
    state.type = $('#type-filter').value;
    state.page = 1;
    loadMedia();
  });

  $('#pagination').addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-page]');
    if (!btn) return;
    state.page = Number(btn.dataset.page);
    loadMedia();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  $('#media-grid').addEventListener('click', (event) => {
    const btn = event.target.closest('.collect-btn');
    if (btn) addToCollection(btn);
  });

  loadMedia();
});
