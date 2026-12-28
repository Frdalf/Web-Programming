<?php

namespace App\Http\Controllers;

use App\Http\Requests\AddToCollectionRequest;
use App\Http\Requests\UpdateCollectionStatusRequest;
use App\Http\Resources\MediaResource;
use App\Http\Resources\UserResource;
use App\Models\Media;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    /** GET /api/users */
    public function index()
    {
        return UserResource::collection(User::withCount('media')->get());
    }

    /** GET /api/users/{user} -> profil + koleksi */
    public function show(User $user)
    {
        return new UserResource($user->load('media')->loadCount('media'));
    }

    /** GET /api/users/{user}/collection?status=PLANNED (tanpa status = semua koleksi) */
    public function collection(Request $request, User $user)
    {
        $request->validate([
            'status' => ['nullable', Rule::in(User::COLLECTION_STATUSES)],
        ]);

        $media = $user->media()
            ->when($request->query('status'), fn ($query, $status) => $query->where('media_user.status', $status))
            ->orderByPivot('created_at', 'desc')
            ->get();

        return MediaResource::collection($media);
    }

    /** POST /api/users/{user}/collection  body: { "media_id": 1 } */
    public function addToCollection(AddToCollectionRequest $request, User $user)
    {
        if ($denied = $this->denyIfNotOwner($user)) {
            return $denied;
        }

        $mediaId = $request->validated('media_id');

        // Laravel tidak otomatis menolak duplikat pada attach(), jadi dicek dulu -> 409
        if ($user->media()->whereKey($mediaId)->exists()) {
            return response()->json([
                'message' => 'Media sudah ada di koleksi pengguna',
            ], 409);
        }

        // status tidak dikirim -> otomatis PLANNED (default kolom di database)
        $user->media()->attach($mediaId);

        return response()->json([
            'message' => 'Media berhasil ditambahkan ke koleksi',
            'data'    => new MediaResource($user->media()->find($mediaId)),
        ], 201);
    }

    /** PATCH /api/users/{user}/collection/{media}  body: { "status": "COMPLETED" } */
    public function updateCollectionStatus(UpdateCollectionStatusRequest $request, User $user, Media $media)
    {
        if ($denied = $this->denyIfNotOwner($user)) {
            return $denied;
        }

        if (! $user->media()->whereKey($media->id)->exists()) {
            return response()->json([
                'message' => 'Media tidak ada di koleksi pengguna',
            ], 404);
        }

        $user->media()->updateExistingPivot($media->id, ['status' => $request->validated('status')]);

        return response()->json([
            'message' => 'Status koleksi berhasil diubah',
            'data'    => new MediaResource($user->media()->find($media->id)),
        ]);
    }

    /** DELETE /api/users/{user}/collection/{media} */
    public function removeFromCollection(User $user, Media $media)
    {
        if ($denied = $this->denyIfNotOwner($user)) {
            return $denied;
        }

        // detach() mengembalikan jumlah baris pivot yang dihapus; 0 = memang tidak ada di koleksi
        if ($user->media()->detach($media->id) === 0) {
            return response()->json([
                'message' => 'Media tidak ada di koleksi pengguna',
            ], 404);
        }

        return response()->json(['message' => 'Media berhasil dihapus dari koleksi']);
    }

    /** Koleksi hanya boleh diubah oleh pemiliknya sendiri (user login = {user} di URL). */
    private function denyIfNotOwner(User $user)
    {
        if (auth('api')->id() !== $user->id) {
            return response()->json(['message' => 'Forbidden. Anda hanya boleh mengubah koleksi milik sendiri'], 403);
        }

        return null;
    }
}
