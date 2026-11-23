# Tugas Demo 4: FlipPlay REST API (Laravel 12)

Lanjutan Demo 3. Engine OOP berbasis CLI kini menjadi REST API dengan database MySQL.

```
Tugas Demo 4/
├── flipplay-api/     project Laravel 12
└── bruno-flipplay/   koleksi Bruno (19 request + test otomatis)
```

## Setup (Mac, MySQL Homebrew)

```bash
brew services start mysql
mysql -u root -e "CREATE DATABASE flipplay;"

cd "Tugas Demo 4/flipplay-api"
cp .env.example .env          # sudah diset ke MySQL, database "flipplay"
composer install
php artisan key:generate
php artisan migrate:fresh --seed
php artisan route:list --path=api
php artisan serve
```

Seeder mengisi **18 media** dari `database/data/kitsu-fallback.json` (data cadangan Kitsu yang sama dengan Demo 3) serta 2 pengguna:
- `1` **Farid**, koleksi awal 2 anime dengan rating tertinggi
- `2` **Nisa**, koleksi masih kosong

## Pengujian di Bruno

1. Bruno → **Open Collection** → pilih folder `bruno-flipplay`.
2. Pilih environment **local** di pojok kanan atas.
3. Jalankan `php artisan migrate:fresh --seed`, lalu klik **⋯** → **Run** pada collection.

Header `Accept: application/json` sudah dipasang di level collection.

## Endpoint

| Method | Endpoint | Fungsi | Status |
|---|---|---|---|
| GET | `/api/media?search=&type=&per_page=` | daftar + cari judul + filter jenis (paginate) | 200 |
| POST | `/api/media` | tambah media | 201 / 422 |
| GET | `/api/media/{media}` | detail + pengguna yang mengoleksi | 200 / 404 |
| PATCH | `/api/media/{media}` | ubah sebagian | 200 / 422 / 404 |
| DELETE | `/api/media/{media}` | hapus media | 200 / 404 |
| GET | `/api/users` | daftar pengguna + jumlah koleksi | 200 |
| GET | `/api/users/{user}` | profil + koleksi | 200 / 404 |
| GET | `/api/users/{user}/collection` | koleksi pengguna | 200 / 404 |
| POST | `/api/users/{user}/collection` | **custom action**: attach media ke koleksi | 201 / 409 / 422 |
| DELETE | `/api/users/{user}/collection/{media}` | **custom action**: detach media dari koleksi | 200 / 404 |

Contoh body `POST /api/media`:
```json
{ "title": "Sousou no Frieren", "type": "manga", "length": 140, "rating": 9.0, "genres": ["Adventure"] }
```

## Pemetaan ke ketentuan demo

| Ketentuan | Implementasi |
|---|---|
| ≥ 2 entitas + relasi Eloquent | `Media` ↔ `User`, `belongsToMany` di kedua model |
| Migration + pivot | `create_media_table`, `create_media_user_table` (FK `constrained()->cascadeOnDelete()`, unique pasangan) |
| CRUD standar Media | `MediaController` (index, store, show, update, destroy) via `Route::apiResource` |
| Form Request | `StoreMediaRequest` (POST `required` / PATCH `sometimes`, judul unik), `AddToCollectionRequest` |
| API Resource + whenLoaded | `MediaResource` (`collected_by`), `UserResource` (`collection`, `whenCounted`) |
| Semua route di `api.php` | cek dengan `php artisan route:list --path=api` |
| Custom action relasi | `addToCollection` (attach) dan `removeFromCollection` (detach) |
| Eager loading | `$media->load('users')`, `$user->load('media')`, `withCount('media')` |
| Bonus Eloquent | accessor `length_label`, mutator `title`, scope `search()` dan `ofType()`, cast `genres` → array |

## Dari Demo 3 (OOP CLI) ke Demo 4 (Laravel)

| Demo 3 | Demo 4 |
|---|---|
| `abstract Media` → `Anime` / `Manga` | satu tabel `media` dengan kolom `type` (`anime`/`manga`) |
| `getLength()` + `getLengthUnit()` | kolom `length` + accessor `length_label` |
| `setRating()` validasi 0–10 | rule `rating: between:0,10` di Form Request |
| `Library::search()` / `getByType()` | query scope `search()` / `ofType()` |
| `User::$collection` (array private) | pivot `media_user` + `belongsToMany` |
| `addToCollection()` tolak duplikat → `false` | cek `exists()` → **409 Conflict** |
| `removeFromCollection()` → `false` | `detach()` mengembalikan 0 → **404** |
| `findByTitle(): ?Media` → `null` | Route Model Binding → otomatis **404** |
| kunci `Tipe:id` | unique `['title', 'type']` |
| `KitsuClient::mapJsonApi()` | `MediaSeeder` (logika mapping yang sama) |

## Persiapan tanya jawab

- **Kenapa `->parameters(['media' => 'media'])` di route?** Laravel mengubah resource `media` ke bentuk singular bahasa Inggris, yaitu `{medium}`. Akibatnya parameter `Media $media` di controller tidak ter-binding. Opsi ini memaksa nama parameternya tetap `{media}`.
- **Kenapa nama pivot `media_user`?** Konvensi Laravel: nama kedua model dalam bentuk singular, diurutkan alfabetis.
- **Kenapa judul unik per jenis, bukan unik total?** "One Piece" ada sebagai anime **dan** manga di data Kitsu. Di Demo 3 masalah ini diselesaikan dengan kunci `Tipe:id`.
- **Kenapa cek duplikat manual padahal ada unique di pivot?** `attach()` tidak menolak duplikat. Tanpa pengecekan, request kedua akan memicu error database (500). Pengecekan `exists()` memberi respons yang jelas (409). Unique di database tetap ada sebagai pengaman terakhir.
- **409 vs 422?** 422 berarti format input salah (judul kosong, `media_id` tidak ada). 409 berarti input valid, tetapi bertentangan dengan data yang sudah ada (media sudah ada di koleksi).
- **Apa fungsi `whenLoaded`?** Relasi hanya ditampilkan kalau sudah di-eager load. Di daftar media, field `collected_by` tidak muncul dan tidak memicu query N+1. Di detail media, field itu muncul karena controller memanggil `load('users')`.
- **Kenapa `cascadeOnDelete()`?** Saat media dihapus, baris pivotnya ikut terhapus sehingga tidak ada koleksi yang menunjuk ke media yang sudah tidak ada.
- **Apakah perlu `lockForUpdate()` seperti di codelab?** Tidak. Attach/detach hanya menambah atau menghapus baris pivot, bukan pola "baca kondisi → ubah kondisi" pada baris yang sama. Kalau dua request attach datang bersamaan, unique `['media_id', 'user_id']` di database yang menolak request kedua.
