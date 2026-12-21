<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('media', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->enum('type', ['anime', 'manga']);        // jenis media (Demo 3: class Anime / Manga)
            $table->unsignedInteger('length')->nullable();  // jumlah episode (anime) / chapter (manga)
            $table->decimal('rating', 3, 1)->nullable();    // skala 0.0 - 10.0
            $table->json('genres')->nullable();             // ["Action", "Drama"]
            $table->string('poster_url')->nullable();
            $table->timestamps();

            // judul tidak boleh duplikat untuk jenis yang sama
            // ("One Piece" boleh ada sebagai anime DAN manga, seperti kunci Tipe:id di Demo 3)
            $table->unique(['title', 'type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('media');
    }
};
