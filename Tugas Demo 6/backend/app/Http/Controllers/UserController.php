<?php

namespace App\Http\Controllers;

use App\Http\Requests\AddToCollectionRequest;
use App\Http\Resources\MediaResource;
use App\Http\Resources\UserResource;
use App\Models\Media;
use App\Models\User;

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

    /** GET /api/users/{user}/collection */
    public function collection(User $user)
    {
        return MediaResource::collection($user->media()->orderByPivot('created_at', 'desc')->get());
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

        $user->media()->attach($mediaId);

        return response()->json([
            'message' => 'Media berhasil ditambahkan ke koleksi',
            'data'    => new MediaResource(Media::find($mediaId)),
        ], 201);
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
