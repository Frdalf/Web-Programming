<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\Studio\MediaStudioController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| PUBLIC (tanpa token)
|--------------------------------------------------------------------------
*/
Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
});

// Katalog media: siapa saja boleh melihat (parameters() agar {media} tidak jadi {medium})
Route::apiResource('media', MediaController::class)
    ->only(['index', 'show'])
    ->parameters(['media' => 'media']);

/*
|--------------------------------------------------------------------------
| PROTECTED (wajib token JWT -> auth:api)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:api')->group(function () {

    Route::prefix('auth')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
    });

    // Pengguna & koleksi: semua role yang login
    Route::get('users', [UserController::class, 'index']);
    Route::get('users/{user}', [UserController::class, 'show']);
    Route::get('users/{user}/collection', [UserController::class, 'collection']);
    Route::post('users/{user}/collection', [UserController::class, 'addToCollection']);
    Route::patch('users/{user}/collection/{media}', [UserController::class, 'updateCollectionStatus']);
    Route::delete('users/{user}/collection/{media}', [UserController::class, 'removeFromCollection']);

    // Creator Studio: HANYA role creator (role middleware berjalan setelah auth:api)
    Route::middleware('role:creator')->prefix('studio')->group(function () {
        Route::apiResource('media', MediaStudioController::class)
            ->parameters(['media' => 'media'])
            ->names('studio.media');
    });
});
