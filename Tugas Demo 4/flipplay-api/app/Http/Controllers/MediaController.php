<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\Request;

class MediaController extends Controller
{
    /** GET /api/media?search=titan&type=anime&per_page=10 */
    public function index(Request $request)
    {
        $request->validate([
            'search'   => ['nullable', 'string', 'max:100'],
            'type'     => ['nullable', 'in:anime,manga'],
            'per_page' => ['nullable', 'integer', 'between:1,50'],
        ]);

        $media = Media::query()
            ->search($request->query('search'))
            ->ofType($request->query('type'))
            ->orderByDesc('rating')
            ->paginate($request->integer('per_page', 10))
            ->withQueryString();

        return MediaResource::collection($media);
    }

    /** POST /api/media -> 201 */
    public function store(StoreMediaRequest $request)
    {
        $media = Media::create($request->validated());

        return (new MediaResource($media))
            ->response()
            ->setStatusCode(201);
    }

    /** GET /api/media/{media} -> detail + pengguna yang mengoleksi */
    public function show(Media $media)
    {
        return new MediaResource($media->load('users'));
    }

    /** PATCH /api/media/{media} */
    public function update(StoreMediaRequest $request, Media $media)
    {
        $media->update($request->validated());

        return new MediaResource($media);
    }

    /** DELETE /api/media/{media} (baris pivot ikut terhapus karena cascadeOnDelete) */
    public function destroy(Media $media)
    {
        $media->delete();

        return response()->json(['message' => 'Media berhasil dihapus']);
    }
}
