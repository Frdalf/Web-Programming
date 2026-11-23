<?php

namespace Database\Seeders;

use App\Models\Media;
use Illuminate\Database\Seeder;

// Mengisi tabel media dari data cadangan Kitsu yang sama dengan Demo 3
// (logika mapping-nya sama dengan KitsuClient::mapJsonApi()).
class MediaSeeder extends Seeder
{
    public function run(): void
    {
        $json = json_decode(file_get_contents(database_path('data/kitsu-fallback.json')), true);

        foreach (['anime' => 'episodeCount', 'manga' => 'chapterCount'] as $type => $lengthKey) {
            $categoryMap = collect($json[$type]['included'] ?? [])
                ->where('type', 'categories')
                ->pluck('attributes.title', 'id');

            foreach ($json[$type]['data'] ?? [] as $row) {
                $attrs  = $row['attributes'];
                $genres = collect($row['relationships']['categories']['data'] ?? [])
                    ->map(fn ($ref) => $categoryMap[$ref['id']] ?? null)
                    ->filter()
                    ->values()
                    ->all();

                Media::updateOrCreate(
                    ['title' => $attrs['canonicalTitle'], 'type' => $type],
                    [
                        'length'     => $attrs[$lengthKey] ?? null,
                        'rating'     => isset($attrs['averageRating']) ? round($attrs['averageRating'] / 10, 1) : null,
                        'genres'     => $genres,
                        'poster_url' => $attrs['posterImage']['small'] ?? null,
                    ]
                );
            }
        }
    }
}
