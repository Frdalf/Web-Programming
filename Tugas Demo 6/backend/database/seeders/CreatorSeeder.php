<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class CreatorSeeder extends Seeder
{
    public function run(): void
    {
        // 'role' tidak ada di $fillable (anti privilege escalation), jadi di-set manual lewat properti.
        $creator = User::firstOrNew(['email' => 'creator@flipplay.test']);
        $creator->name = 'Creator FlipPlay';
        $creator->password = 'password';   // di-hash otomatis oleh cast 'hashed'
        $creator->role = 'creator';
        $creator->save();
    }
}
