# FlipPlay — Praktikum Pemrograman Web

**Farid Al Farizi** · Informatika, Universitas Muhammadiyah Malang · Laboratorium Informatika UMM

FlipPlay adalah platform katalog anime dan manga yang dikembangkan selama satu semester Praktikum Pemrograman Web. Pengguna dapat menjelajahi katalog, mencari dan memfilter konten, serta menyimpan konten favorit ke koleksi pribadi. Pengguna dengan role **creator** dapat mengelola konten melalui **Creator Studio**: menambah, mengubah, menghapus, dan mengunggah thumbnail.

Aplikasi terdiri dari **REST API Laravel** dengan autentikasi JWT dan **frontend HTML, CSS, JavaScript murni** yang terhubung ke API.

> Versi FlipPlay terbaru ada di folder **[`Tugas Demo 6`](Tugas%20Demo%206)**. Folder lain berisi hasil Codelab dan Tugas Demo dari setiap modul.

---

## Teknologi

| Bagian | Teknologi |
|---|---|
| Backend | Laravel 12, PHP 8.4, JWT Auth (`php-open-source-saver/jwt-auth`) |
| Database | MySQL (atau SQLite) |
| Frontend | HTML, CSS, JavaScript murni (Fetch API, FormData, localStorage) |
| Pengujian API | Postman |
| Data awal | API publik Kitsu (poster dan data anime/manga) melalui seeder |

---

## Struktur Repository

```
Web-Programming/
├── Codelab 1 … Codelab 6        # latihan tiap modul
├── Tugas Demo 1 … Tugas Demo 5  # tahapan pengembangan FlipPlay
└── Tugas Demo 6/                # FlipPlay versi terbaru (dipakai untuk UAP)
    ├── backend/                 # REST API Laravel
    ├── frontend/                # halaman web (index, login, register, studio)
    ├── postman/                 # Postman Collection
    ├── API.md                   # dokumentasi endpoint
    └── README.md                # dokumentasi teknis Demo 6
```

---

## Instalasi dan Konfigurasi

### Prasyarat

- PHP 8.4, Composer
- MySQL (misalnya lewat Homebrew: `brew install mysql`)
- VS Code dengan ekstensi **Live Server**
- Postman

### 1. Clone repository

```bash
git clone https://github.com/Frdalf/Web-Programming.git
cd "Web-Programming/Tugas Demo 6/backend"
```

### 2. Install dependensi dan siapkan `.env`

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan jwt:secret
```

Semua konfigurasi sensitif (kredensial database, `APP_KEY`, `JWT_SECRET`) disimpan di file `.env`, tidak ditulis di source code. File `.env` tidak ikut di-commit, sedangkan `.env.example` berisi daftar variabel tanpa nilai rahasia.

### 3. Siapkan database

Nyalakan MySQL lalu buat database:

```bash
brew services start mysql
mysql -u root -e "CREATE DATABASE IF NOT EXISTS flipplay;"
```

Sesuaikan bagian database di `.env`:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=flipplay
DB_USERNAME=root
DB_PASSWORD=
```

Jalankan migration, seeder, dan storage link:

```bash
php artisan migrate --seed
php artisan storage:link
```

---

## Menjalankan Proyek

### Backend

```bash
cd "Tugas Demo 6/backend"
php artisan serve
```

API berjalan di `http://127.0.0.1:8000/api`. Cek dengan membuka `http://127.0.0.1:8000/api/media`; jika berhasil, akan tampil data JSON.

### Frontend

1. Buka folder `Tugas Demo 6/frontend` di VS Code.
2. Klik kanan `index.html` → **Open with Live Server**.
3. Alamat API diatur di satu tempat: `frontend/js/config.js` (`API_BASE_URL`).

Jika frontend dijalankan di alamat selain `http://127.0.0.1:5500`, tambahkan alamat tersebut di `backend/config/cors.php` (atau isi `FRONTEND_URL` di `.env`), lalu jalankan `php artisan config:clear`.

### Pengujian API dengan Postman

1. Buka Postman → **Import** → pilih `Tugas Demo 6/postman/FlipPlay-Demo6.postman_collection.json`.
2. Jalankan request **Auth → Login Creator** terlebih dahulu. Token tersimpan otomatis ke variabel koleksi `{{token}}`.
3. Request lain di folder Katalog, Pengguna & Koleksi, dan Creator Studio dapat langsung dijalankan.

Daftar lengkap endpoint ada di [`Tugas Demo 6/API.md`](Tugas%20Demo%206/API.md).

---

## Akun Demo

Tersedia setelah `php artisan migrate --seed`:

| Role | Email | Password |
|---|---|---|
| creator | `creator@flipplay.test` | `password` |
| user | `farid@flipplay.test` | `password` |
| user | `nisa@flipplay.test` | `password` |

Akun yang dibuat dari halaman **Daftar** selalu mendapat role `user`. Role `creator` hanya diberikan melalui seeder atau database, agar pengguna tidak dapat menjadikan dirinya creator.

---

## Fitur dan Cara Penggunaan

### 1. Registrasi, Login, dan Logout
- **Daftar:** buka halaman **Daftar**, isi nama, email, dan password (minimal 8 karakter). Setelah berhasil, pengguna langsung masuk ke beranda.
- **Login:** buka halaman **Login**, masukkan email dan password.
- **Logout:** klik tombol **Logout** di navbar. Token di browser dihapus dan token di server dimasukkan ke blacklist, sehingga tidak dapat digunakan lagi.
- Token JWT dan role disimpan di `localStorage` dan otomatis dilampirkan pada setiap request yang membutuhkan login.

### 2. Katalog Anime & Manga
- Beranda menampilkan daftar konten beserta poster, jenis, rating, jumlah episode/chapter, dan genre.
- **Cari dan filter:** ketik judul di kolom pencarian dan/atau pilih jenis (Anime/Manga), lalu klik **Cari**.
- **Pagination:** gunakan tombol **Sebelumnya / Berikutnya** di bawah daftar.
- Katalog dapat dilihat tanpa login.

### 3. Koleksi Pribadi
- Klik **+ Koleksi** pada kartu konten untuk menyimpannya ke koleksi akun yang sedang login.
- Jika belum login, pengguna diarahkan ke halaman login.
- Konten yang sama tidak dapat ditambahkan dua kali.

### 4. Creator Studio (khusus role creator)
- Login dengan akun creator, lalu klik menu **Creator Studio** di navbar. Menu ini tidak tampil untuk role `user`.
- **Tambah konten:** isi judul, jenis, episode/chapter, rating, genre (pisahkan dengan koma), URL poster (opsional), dan pilih file **Thumbnail** (JPG/PNG/WEBP, maksimal 2 MB), lalu klik **Simpan**.
- **Ubah konten:** klik **Ubah** pada tabel, sesuaikan data, lalu klik **Simpan Perubahan**. Thumbnail boleh dikosongkan agar file lama tetap dipakai.
- **Hapus konten:** klik **Hapus** lalu konfirmasi. File thumbnail ikut terhapus.
- **Lihat file:** klik **Lihat file** untuk membuka thumbnail yang diunggah melalui URL dari API.

### 5. Keamanan dan Penanganan Error
- **Proteksi role di backend:** endpoint Creator Studio dijaga middleware `auth:api` dan `role:creator`. Membuka `studio.html` tanpa login atau dengan role `user` akan dialihkan ke halaman login.
- **401 (sesi berakhir):** token dihapus dan pengguna dikembalikan ke halaman login dengan pesan "Sesi berakhir".
- **403 (akses ditolak):** ditampilkan pesan bahwa akun tidak memiliki izin, tanpa membuat halaman error.
- **422 (validasi):** pesan error ditampilkan di bawah setiap field yang salah.
- **Loading state:** indikator loading saat memuat data, dan tombol dinonaktifkan selama request berjalan untuk mencegah double-submit.

---

## Fitur Baru UAP (Development Challenge)

_Akan dilengkapi setelah pelaksanaan UAP._

- **Challenge:** —
- **Fitur baru:** —
- **Endpoint baru:** —

### Fitur yang Belum Selesai / Kendala

_Akan dilengkapi setelah pelaksanaan UAP (jika ada)._
