# FlipPlay — Tugas Demo 6

Integrasi frontend (HTML, CSS, JavaScript murni) dengan REST API FlipPlay (Laravel + JWT) dari Demo 5. Pengguna bisa menjelajahi katalog anime & manga, menyimpan konten ke koleksi pribadi beserta statusnya, dan pengguna dengan role **creator** dapat mengelola konten lewat **Creator Studio** (tambah, ubah, hapus, upload thumbnail).

## Teknologi

| Bagian | Teknologi |
|---|---|
| Backend | Laravel 12, PHP 8.4, JWT (`php-open-source-saver/jwt-auth`), MySQL / SQLite |
| Frontend | HTML, CSS, JavaScript murni (fetch API, FormData, localStorage) |
| Pengujian | PHPUnit (`php artisan test`), Postman (`postman/FlipPlay-Demo6.postman_collection.json`) |

## Struktur Folder

```
Tugas Demo 6/
├── backend/                 # REST API Laravel (lanjutan Demo 5)
│   ├── app/Http/Controllers # AuthController, MediaController, UserController, Studio/MediaStudioController
│   ├── app/Http/Middleware  # CheckRole (role:creator)
│   ├── database/migrations  # tabel users, media, media_user (koleksi + status)
│   ├── tests/Feature        # CollectionStatusTest
│   ├── config/cors.php      # origin frontend yang diizinkan
│   └── .env.example
├── frontend/
│   ├── index.html           # beranda: katalog konten
│   ├── login.html / register.html
│   ├── collection.html      # Koleksi Saya: daftar, ubah/filter status, hapus
│   ├── studio.html          # Creator Studio (khusus creator)
│   ├── css/style.css
│   └── js/
│       ├── config.js        # API_BASE_URL (konfigurasi terpusat)
│       ├── api.js           # apiFetch, sesi, navbar, logout, penanganan 401
│       ├── auth.js          # login & register
│       ├── home.js          # katalog + tambah ke koleksi
│       ├── collection.js    # koleksi pribadi + status
│       └── studio.js        # route guard + CRUD + upload FormData
├── postman/FlipPlay-Demo6.postman_collection.json
├── API.md                   # dokumentasi endpoint
└── README.md
```

## Akun Demo

Tersedia setelah `php artisan migrate --seed`:

| Role | Email | Password |
|---|---|---|
| creator | `creator@flipplay.test` | `password` |
| user | `farid@flipplay.test` | `password` |
| user | `nisa@flipplay.test` | `password` |

Akun baru dari halaman **Daftar** selalu mendapat role `user`.

## Cara Menjalankan Backend

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan jwt:secret
```

Atur database di `.env` (MySQL: buat database `flipplay` dulu; atau SQLite: `DB_CONNECTION=sqlite` dan buat file `database/database.sqlite`). Lalu:

```bash
php artisan migrate --seed
php artisan storage:link      # agar file thumbnail bisa diakses lewat URL
php artisan serve             # http://127.0.0.1:8000
```

Jika proyek sudah pernah dijalankan sebelumnya, cukup `php artisan migrate` untuk menambahkan kolom `status`; koleksi lama otomatis berstatus `PLANNED`.

Cek: buka `http://127.0.0.1:8000/api/media`, harus tampil JSON.

## Cara Menjalankan Frontend

1. Buka folder `frontend` di VS Code.
2. Klik kanan `index.html` → **Open with Live Server** (alamat `http://127.0.0.1:5500`).
3. Alamat API diatur di satu tempat: `frontend/js/config.js` (`API_BASE_URL`).

Jika frontend dijalankan di alamat lain, tambahkan alamat tersebut ke `allowed_origins` di `backend/config/cors.php` (atau isi `FRONTEND_URL` di `.env`), lalu jalankan `php artisan config:clear`.

## Fitur

- **Autentikasi**: register, login, token JWT dan role disimpan di `localStorage`, token dilampirkan otomatis oleh `apiFetch`, logout memanggil `POST /api/auth/logout` lalu menghapus token.
- **Role**: menu Creator Studio hanya tampil untuk creator; `studio.html` punya route guard (tanpa login / role user → dialihkan ke login) dan memverifikasi role ke `GET /api/auth/me`.
- **Penanganan error**: 401 → sesi dihapus dan pengguna kembali ke login dengan pesan "Sesi berakhir"; 403 → pesan akses ditolak tanpa crash; 422 → error tampil per field.
- **Upload file**: thumbnail dikirim dengan `FormData`; ubah data memakai `POST` + `_method=PATCH`; file ditampilkan dari `thumbnail_url` hasil API.
- **Loading state**: indikator loading saat memuat data, tombol submit dinonaktifkan selama request.

## Koleksi dan Status

Halaman **Koleksi Saya** (`collection.html`, wajib login) menampilkan media yang disimpan pengguna beserta statusnya.

| Status | Label di halaman | Keterangan |
|---|---|---|
| `PLANNED` | Direncanakan | Status awal, diberikan otomatis saat media ditambahkan |
| `IN_PROGRESS` | Sedang berjalan | Sedang ditonton / dibaca |
| `COMPLETED` | Selesai | Sudah selesai |

- **Ubah status**: lewat dropdown di setiap kartu media.
- **Filter**: pilih satu status, atau **Semua koleksi** untuk menampilkan semuanya.
- **Hapus**: menghapus media dari koleksi (dengan konfirmasi); media tetap ada di katalog.
- **Hak akses**: koleksi dapat dilihat semua pengguna yang login, tetapi hanya pemiliknya yang dapat menambah, mengubah status, atau menghapus.

Status disimpan di tabel pivot `media_user`, sehingga media yang sama dapat memiliki status berbeda untuk setiap pengguna.

## Pengujian

**Tes otomatis** memakai SQLite di memori (butuh ekstensi `pdo_sqlite`), sehingga tidak mengubah database utama:

```bash
cd backend
php artisan test
```

**Postman**: import file di folder `postman/`, jalankan backend, lalu klik **Run** untuk seluruh koleksi. Request harus berurutan karena token diambil dari request login.

- Pengujian memakai database yang sedang aktif dan menambah satu akun baru setiap kali dijalankan.
- Media dengan id 18 (*Horimiya*) tidak boleh sudah ada di koleksi Farid; media ini ditambahkan lalu dihapus selama pengujian.
- Untuk menguji upload thumbnail, pilih file gambar secara manual di request terkait.

## Dokumentasi Endpoint

Lihat [API.md](API.md).
