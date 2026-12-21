<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Media extends Model
{
    // "media" tidak diubah ke bentuk jamak oleh Laravel, tapi ditulis eksplisit agar jelas.
    protected $table = 'media';

    protected $fillable = ['title', 'type', 'length', 'rating', 'genres', 'poster_url', 'thumbnail'];

    protected $casts = [
        'genres' => 'array',     // JSON di database <-> array di PHP
        'rating' => 'float',
        'length' => 'integer',
    ];

    /** Relasi many-to-many: satu media bisa dikoleksi banyak pengguna. */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'media_user')->withTimestamps();
    }

    /** Accessor: "25 episode" / "139 chapter" (pengganti getLengthUnit() di Demo 3). */
    protected function lengthLabel(): Attribute
    {
        return Attribute::get(function () {
            $unit = $this->type === 'manga' ? 'chapter' : 'episode';
            return ($this->length ?? '?') . " {$unit}";
        });
    }

    /** Mutator: rapikan spasi berlebih pada judul sebelum disimpan. */
    protected function title(): Attribute
    {
        return Attribute::set(fn (string $value) => trim(preg_replace('/\s+/', ' ', $value)));
    }

    /** Query scope: Media::search('titan') (pengganti Library::search() di Demo 3). */
    public function scopeSearch(Builder $query, ?string $keyword): Builder
    {
        return $keyword ? $query->where('title', 'like', "%{$keyword}%") : $query;
    }

    /** Query scope: Media::ofType('anime') (pengganti Library::getByType()). */
    public function scopeOfType(Builder $query, ?string $type): Builder
    {
        return $type ? $query->where('type', $type) : $query;
    }
}
