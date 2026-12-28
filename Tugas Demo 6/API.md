# Dokumentasi Endpoint API FlipPlay

Base URL lokal: `http://127.0.0.1:8000/api`

Endpoint yang membutuhkan login memakai header:

```
Authorization: Bearer <token>
Accept: application/json
```

## Daftar Endpoint

| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| POST | `/auth/register` | Tidak | — | Daftar akun baru (role selalu `user`), mengembalikan token |
| POST | `/auth/login` | Tidak | — | Login, mengembalikan `user` dan `token` |
| GET | `/auth/me` | Ya (Bearer) | Semua | Profil pengguna yang sedang login |
| POST | `/auth/logout` | Ya (Bearer) | Semua | Logout, token masuk blacklist |
| GET | `/media` | Tidak | — | Katalog konten (`search`, `type`, `per_page`, `page`) |
| GET | `/media/{id}` | Tidak | — | Detail konten + pengguna yang mengoleksi |
| GET | `/users` | Ya (Bearer) | Semua | Daftar pengguna + jumlah koleksi |
| GET | `/users/{id}` | Ya (Bearer) | Semua | Profil pengguna + koleksinya |
| GET | `/users/{id}/collection` | Ya (Bearer) | Semua | Koleksi milik pengguna beserta `status`; filter opsional `?status=` (tanpa filter = semua) |
| POST | `/users/{id}/collection` | Ya (Bearer) | Pemilik akun | Tambah konten ke koleksi sendiri (`media_id`), status awal otomatis `PLANNED` |
| PATCH | `/users/{id}/collection/{media_id}` | Ya (Bearer) | Pemilik akun | Ubah status konten di koleksi sendiri (`status`) |
| DELETE | `/users/{id}/collection/{media_id}` | Ya (Bearer) | Pemilik akun | Hapus konten dari koleksi sendiri |
| GET | `/studio/media` | Ya (Bearer) | creator | Daftar konten di Creator Studio |
| POST | `/studio/media` | Ya (Bearer) | creator | Tambah konten (multipart, mendukung upload `thumbnail`) |
| GET | `/studio/media/{id}` | Ya (Bearer) | creator | Detail konten |
| PATCH | `/studio/media/{id}` | Ya (Bearer) | creator | Ubah konten (dengan file: `POST` + field `_method=PATCH`) |
| DELETE | `/studio/media/{id}` | Ya (Bearer) | creator | Hapus konten beserta file thumbnail |

## Body Request

**Register** (`application/json`)

```json
{ "name": "Budi", "email": "budi@test.com", "password": "password123" }
```

**Login** (`application/json`)

```json
{ "email": "creator@flipplay.test", "password": "password" }
```

Respons login dan register **tidak** dibungkus `data`:

```json
{ "message": "Login berhasil", "user": { "id": 3, "name": "Creator FlipPlay", "role": "creator" }, "token": "eyJ..." }
```

**Ubah status koleksi** (`application/json`)

```json
{ "status": "IN_PROGRESS" }
```

Nilai `status`: `PLANNED` (status awal), `IN_PROGRESS`, `COMPLETED`. Nilai lain menghasilkan 422.

**Tambah / ubah konten Studio** (`multipart/form-data`)

| Field | Aturan |
|---|---|
| `title` | wajib saat tambah, unik per jenis, maks 255 |
| `type` | wajib saat tambah, `anime` atau `manga` |
| `length` | opsional, bilangan bulat ≥ 0 |
| `rating` | opsional, 0–10 |
| `genres[]` | opsional, array teks |
| `poster_url` | opsional, URL valid |
| `thumbnail` | opsional, gambar jpg/jpeg/png/webp, maks 2 MB |
| `_method` | isi `PATCH` saat mengubah konten dengan file |

Respons konten berisi `thumbnail_url`, URL publik file yang diunggah (contoh `http://127.0.0.1:8000/storage/thumbnails/xxx.png`).

## Kode Status

| Kode | Arti |
|---|---|
| 200 | Berhasil |
| 201 | Data berhasil dibuat |
| 401 | Belum login, token tidak valid, kedaluwarsa, atau sudah logout |
| 403 | Login tapi tidak berhak (misal role `user` membuka Creator Studio) |
| 404 | Data tidak ditemukan |
| 409 | Konten sudah ada di koleksi |
| 422 | Validasi gagal, detail per field ada di `errors` |
