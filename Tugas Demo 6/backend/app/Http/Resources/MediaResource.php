<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MediaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'           => $this->id,
            'title'        => $this->title,
            'type'         => $this->type,
            'length'       => $this->length,
            'length_label' => $this->length_label,   // dari accessor
            'rating'       => $this->rating,
            'genres'       => $this->genres ?? [],
            'poster_url'   => $this->poster_url,
            'thumbnail_url' => $this->thumbnail ? asset('storage/'.$this->thumbnail) : null,
            // hanya muncul jika relasi di-eager load (with / load)
            'collected_by' => UserResource::collection($this->whenLoaded('users')),
            // hanya muncul saat media dibaca lewat relasi (ada data pivot)
            'status'       => $this->whenPivotLoaded('media_user', fn () => $this->pivot->status),
            'added_at'     => $this->whenPivotLoaded('media_user', fn () => $this->pivot->created_at),
            'created_at'   => $this->created_at,
        ];
    }
}
