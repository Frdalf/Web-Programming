# Modul 5: Autentikasi JWT, Middleware, RBAC & File Upload

Lanjutan proyek Modul 4 (REST API perpustakaan). Mencakup Codelab 1-4.

## Setup (urut)

```bash
composer install
cp .env.example .env
php artisan key:generate
composer require php-open-source-saver/jwt-auth
php artisan vendor:publish --provider="PHPOpenSourceSaver\JWTAuth\Providers\LaravelServiceProvider"
php artisan jwt:secret
touch database/database.sqlite   # jika memakai SQLite
php artisan migrate --seed
php artisan db:seed --class=AdminSeeder   # jalankan SEKALI saja
php artisan storage:link
php artisan serve
```


Akun admin dari seeder: `admin@gmail.com` / `11223344`.

## Aturan akses endpoint (hasil analisis Codelab 3)

| Endpoint | Guest | User | Admin |
|---|---|---|---|
| POST /api/auth/register, /login | ok | ok | ok |
| GET /api/books, /api/books/{id} | ok | ok | ok |
| POST/PUT/PATCH/DELETE /api/books | 401 | 403 | ok |
| /api/members (semua), borrow-book, return-book | 401 | 403 | ok |
| GET /api/auth/me, POST /api/auth/logout | 401 | ok | ok |

Alasan members/borrow/return khusus admin: tabel `users` dan `members` tidak terhubung,
jadi kalau user biasa boleh memanggilnya, ia bisa meminjamkan buku atas nama member mana pun.
Peminjaman diproses oleh pengelola perpustakaan (admin).

## Checklist pengujian Postman

1. Register (201), register email sama / data kosong (422), register dengan `"role":"admin"` tetap jadi `user`
2. Login benar (200 + token), login salah (401)
3. `GET /auth/me` tanpa token (401), dengan Bearer token (200)
4. `POST /auth/logout`, lalu pakai token yang sama lagi di `/auth/me` (401)
5. User biasa `POST /books` (403), admin `POST /books` (201)
6. Upload: form-data `title`, `author`, `file_path` (File). Coba file `.php` / `.txt` (422) dan gambar valid (201 + `file_url`)
7. Update dengan file baru: kirim **POST** + field `_method=PATCH` (form-data). PATCH murni dengan multipart tidak mengisi file di PHP.
8. Admin: borrow-book, return-book. User biasa: 403.

## Catatan

- `MemberController` bawaan Modul 4 hanya punya `index`, `show`, `borrowBook`, `returnBook`.
  `POST/PUT/DELETE /api/members` terdaftar oleh `apiResource` tetapi methodnya belum ada (bawaan Modul 4).
