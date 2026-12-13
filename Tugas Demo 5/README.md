# FlipPlay API — Demo Modul 5 (JWT, Role, Creator Studio & Upload)

Pengembangan dari Demo 4: API sekarang punya login JWT, dua role (`user`, `creator`),
Creator Studio khusus creator, dan upload thumbnail.

## Setup (urutan penting)

```bash
cd flipplay-api
composer install
composer require php-open-source-saver/jwt-auth
php artisan vendor:publish --provider="PHPOpenSourceSaver\JWTAuth\Providers\LaravelServiceProvider"
cp .env.example .env            # lalu isi DB_* (MySQL: DB_DATABASE=flipplay)
php artisan key:generate
php artisan jwt:secret          # harus SETELAH .env ada
php artisan migrate:fresh --seed
php artisan storage:link        # kalau public/storage sudah berupa folder biasa: hapus/rename dulu
php artisan serve
```

Akun seeder (password semua `password`): `farid@flipplay.test` (user), `nisa@flipplay.test` (user), `creator@flipplay.test` (creator).

Bruno: Open Collection → folder `bruno-flipplay` → pilih environment `local` → Run Collection (urut, jangan diacak).
Batas upload thumbnail 2 MB, sama dengan default PHP, jadi tidak perlu ubah php.ini.

## Endpoint

| Method | URL | Akses |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | publik |
| GET | /api/auth/me, POST /api/auth/logout | token |
| GET | /api/media, /api/media/{id} | publik (katalog) |
| GET | /api/users, /api/users/{id}, /api/users/{id}/collection | token |
| POST/DELETE | /api/users/{id}/collection[/{media}] | token, hanya koleksi milik sendiri (403 jika bukan) |
| GET/POST/PATCH/DELETE | /api/studio/media[/{id}] | token + role **creator** |

Kirim thumbnail: `POST /api/studio/media` (multipart, field `thumbnail`). Ganti thumbnail: `POST /api/studio/media/{id}` + field `_method=PATCH`.

## Pemetaan ke rubrik Demo

| Komponen | Di mana |
|---|---|
| JWT (10) | `AuthController`, guard `api` driver `jwt` di `config/auth.php`, `User implements JWTSubject`, logout = blacklist token |
| Proteksi route (10) | `routes/api.php`: grup publik vs grup `auth:api`; 401 JSON via `bootstrap/app.php` |
| RBAC (10) | kolom `role` default `user`, tidak ada di `$fillable`; creator dibuat `CreatorSeeder`; `CheckRole` (alias `role`) → 403 |
| Creator Studio (10) | `Studio/MediaStudioController`, semua rute di grup `auth:api` + `role:creator`; CRUD lama di `/api/media` dibuat read-only |
| File upload (5) | validasi `image|mimes:jpg,jpeg,png,webp|max:2048`, disimpan di disk `public`, `thumbnail_url` di `MediaResource`, file lama/ikut terhapus saat ganti/hapus |
| Pengujian (5) | `bruno-flipplay`: 61 request, 90 tes (sukses & gagal: 401, 403, 404, 409, 422) |

## Bahan tanya jawab (Pemahaman)

- **401 vs 403?** 401 = belum terautentikasi (token tidak ada/palsu/sudah logout). 403 = sudah login tapi role tidak berhak.
- **Kenapa `role` tidak di `$fillable`?** Supaya penyerang tidak bisa mendaftar dengan `"role":"creator"` (privilege escalation). Request 02 di folder Auth membuktikannya.
- **Kenapa `role:creator` harus setelah `auth:api`?** Middleware role butuh user yang sudah dikenali; tanpa itu tidak ada role yang dicek.
- **Logout di JWT?** Token stateless, jadi saat logout di-blacklist; pemakaian ulang → 401.
- **Kenapa PATCH ganti thumbnail pakai POST + `_method`?** PHP tidak mengisi `$_FILES` untuk PATCH multipart.
- **Disk `public` vs `local`?** `local` privat; `public` bisa diakses lewat symlink `public/storage` (`storage:link`).
- **Kenapa ada claim `role` di token?** Hanya informasi; keputusan akses tetap dibaca dari database saat request.
