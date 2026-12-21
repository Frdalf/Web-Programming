<?php

namespace App\Http\Controllers\Studio;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

/**
 * Creator Studio: CRUD konten, seluruh endpoint hanya untuk role "creator"
 * (dijaga di routes/api.php lewat auth:api + role:creator).
 */
class MediaStudioController extends Controller
{
    /** GET /api/studio/media */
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
            ->latest('id')
            ->paginate($request->integer('per_page', 10))
            ->withQueryString();

        return MediaResource::collection($media);
    }

    /** POST /api/studio/media (multipart/form-data bila ada thumbnail) -> 201 */
    public function store(StoreMediaRequest $request)
    {
        $data = $request->safe()->except('thumbnail');

        if ($request->hasFile('thumbnail')) {
            $data['thumbnail'] = $request->file('thumbnail')->store('thumbnails', 'public');
        }

        $media = Media::create($data);

        return (new MediaResource($media))->response()->setStatusCode(201);
    }

    /** GET /api/studio/media/{media} */
    public function show(Media $media)
    {
        return new MediaResource($media->load('users'));
    }

    /**
     * PATCH /api/studio/media/{media}
     * Untuk kirim file: POST + field _method=PATCH (PHP tidak mengisi $_FILES pada PATCH multipart).
     */
    public function update(StoreMediaRequest $request, Media $media)
    {
        $data = $request->safe()->except('thumbnail');

        if ($request->hasFile('thumbnail')) {
            $this->deleteThumbnail($media);   // hapus file lama agar tidak jadi sampah
            $data['thumbnail'] = $request->file('thumbnail')->store('thumbnails', 'public');
        }

        $media->update($data);

        return new MediaResource($media);
    }

    /** DELETE /api/studio/media/{media} -> file thumbnail ikut dihapus */
    public function destroy(Media $media)
    {
        $this->deleteThumbnail($media);
        $media->delete();

        return response()->json(['message' => 'Media berhasil dihapus']);
    }

    private function deleteThumbnail(Media $media): void
    {
        if ($media->thumbnail) {
            Storage::disk('public')->delete($media->thumbnail);
        }
    }
}
