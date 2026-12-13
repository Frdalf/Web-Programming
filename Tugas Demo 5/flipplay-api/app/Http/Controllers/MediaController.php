<?php

namespace App\Http\Controllers;

use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\Request;

// Katalog publik (read-only). Operasi tulis ada di Studio\MediaStudioController (khusus creator).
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

    /** GET /api/media/{media} -> detail + pengguna yang mengoleksi */
    public function show(Media $media)
    {
        return new MediaResource($media->load('users'));
    }
}
