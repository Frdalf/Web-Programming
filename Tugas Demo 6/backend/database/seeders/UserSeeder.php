<?php

namespace Database\Seeders;

use App\Models\Media;
use App\Models\User;
use Illuminate\Database\Seeder;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $farid = User::updateOrCreate(
            ['email' => 'farid@flipplay.test'],
            ['name' => 'Farid', 'password' => 'password']
        );

        User::updateOrCreate(
            ['email' => 'nisa@flipplay.test'],
            ['name' => 'Nisa', 'password' => 'password']
        );

        // Koleksi awal Farid: 2 anime teratas (sync = tidak dobel walau seeder dijalankan ulang)
        $farid->media()->sync(Media::where('type', 'anime')->orderByDesc('rating')->take(2)->pluck('id'));
    }
}
