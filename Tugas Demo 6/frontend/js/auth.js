// ============================================================
// auth.js — halaman login.html dan register.html
// Login & register memakai fetch manual (bukan apiFetch):
// saat itu belum ada token, dan 401 di sini berarti password salah,
// bukan sesi yang berakhir.
// ============================================================

async function submitAuth(form, endpoint, successMessage) {
  clearFieldErrors(form);
  const button = form.querySelector('button[type="submit"]');
  setLoading(button, true);

  const payload = Object.fromEntries(new FormData(form));

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await response.json().catch(() => ({}));

    if (response.status === 422) {
      showFieldErrors(form, result.errors || {});
      return;
    }
    if (!response.ok) {
      showAlert(result.message || 'Permintaan gagal.', 'error');
      return;
    }

    Session.save(result); // simpan token + role dari respons API
    setFlash(successMessage(result.user), 'success');
    window.location.href = 'index.html';
  } catch {
    showAlert('Tidak bisa terhubung ke server. Pastikan backend berjalan.', 'error');
  } finally {
    setLoading(button, false);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  // Halaman login tetap bisa dibuka walau sudah login (misalnya user biasa
  // yang dialihkan dari Creator Studio dan ingin masuk sebagai creator).
  // Login baru akan menimpa sesi lama.

  $('#login-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    submitAuth(event.target, '/auth/login', (user) => `Selamat datang, ${user.name}!`);
  });

  $('#register-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    submitAuth(event.target, '/auth/register', (user) => `Registrasi berhasil. Halo, ${user.name}!`);
  });
});
