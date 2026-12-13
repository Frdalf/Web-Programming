<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

// Dipakai untuk POST (store) dan PATCH (update).
// POST -> field wajib (required), PATCH -> boleh sebagian (sometimes).
class StoreMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $required = $this->isMethod('PATCH') ? 'sometimes' : 'required';
        $current  = $this->route('media');                         // null saat POST, model Media saat PATCH
        $type     = $this->input('type', $current?->type);         // saat PATCH tanpa type, pakai type lama

        return [
            // unik per jenis; abaikan media yang sedang di-update agar judulnya sendiri tidak dianggap duplikat
            'title'      => [
                $required, 'string', 'max:255',
                Rule::unique('media', 'title')->where('type', $type)->ignore($current),
            ],
            'type'       => [$required, Rule::in(['anime', 'manga'])],
            'length'     => ['nullable', 'integer', 'min:0'],
            'rating'     => ['nullable', 'numeric', 'between:0,10'],
            'genres'     => ['nullable', 'array'],
            'genres.*'   => ['string', 'max:50'],
            'poster_url' => ['nullable', 'url', 'max:255'],
            // upload thumbnail: harus gambar jpg/jpeg/png/webp, maks 2 MB (2048 KB)
            'thumbnail'  => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'Judul media wajib diisi',
            'title.unique'   => 'Judul media dengan jenis yang sama sudah ada di FlipPlay',
            'type.required'  => 'Jenis media wajib diisi',
            'type.in'        => 'Jenis media harus anime atau manga',
            'rating.between' => 'Rating harus di antara 0 - 10',
            'poster_url.url' => 'Poster harus berupa URL yang valid',
            'thumbnail.image' => 'Thumbnail harus berupa gambar',
            'thumbnail.mimes' => 'Thumbnail harus berformat jpg, jpeg, png, atau webp',
            'thumbnail.max'   => 'Ukuran thumbnail maksimal 2 MB',
            'thumbnail.uploaded' => 'Thumbnail gagal diunggah (kemungkinan melebihi batas ukuran server)',
        ];
    }
}
