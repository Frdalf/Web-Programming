<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'               => $this->id,
            'name'             => $this->name,
            'email'            => $this->email,
            'collection_count' => $this->whenCounted('media'),
            'collection'       => MediaResource::collection($this->whenLoaded('media')),
        ];
    }
}
