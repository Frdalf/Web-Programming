<?php

use App\Http\Controllers\MediaController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

// CRUD standar Media. parameters() dipakai karena Laravel mengubah "media" menjadi
// "{medium}" (bentuk singular bahasa Inggris); di sini dipaksa tetap "{media}".
Route::apiResource('media', MediaController::class)->parameters(['media' => 'media']);

// Pengguna (read-only)
Route::get('users', [UserController::class, 'index']);
Route::get('users/{user}', [UserController::class, 'show']);

// Custom action di luar CRUD: mengubah relasi many-to-many (pivot media_user)
Route::get('users/{user}/collection', [UserController::class, 'collection']);
Route::post('users/{user}/collection', [UserController::class, 'addToCollection']);
Route::delete('users/{user}/collection/{media}', [UserController::class, 'removeFromCollection']);
