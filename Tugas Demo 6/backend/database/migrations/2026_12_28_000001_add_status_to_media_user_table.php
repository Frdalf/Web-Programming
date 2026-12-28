<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Status koleksi disimpan di pivot karena milik pasangan pengguna + media, bukan milik media.
// default PLANNED: berlaku untuk media baru sekaligus koleksi yang sudah ada sebelumnya.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('media_user', function (Blueprint $table) {
            $table->enum('status', ['PLANNED', 'IN_PROGRESS', 'COMPLETED'])->default('PLANNED')->after('user_id');
        });
    }

    public function down(): void
    {
        Schema::table('media_user', function (Blueprint $table) {
            $table->dropColumn('status');
        });
    }
};
