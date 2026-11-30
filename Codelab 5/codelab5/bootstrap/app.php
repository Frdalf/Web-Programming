<?php

use App\Http\Middleware\CheckRole;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        // Nama pendek untuk middleware role -> dipakai sebagai role:admin
        $middleware->alias([
            'role' => CheckRole::class,
        ]);

        // API tidak punya halaman login, jadi jangan redirect user yang belum login.
        // Tanpa ini Laravel memanggil route('login') dan hasilnya error 500.
        $middleware->redirectGuestsTo(fn (Request $request) => null);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        // Semua error pada /api/* selalu berbentuk JSON
        // (422 untuk validasi gagal, 401 untuk belum login), tanpa harus kirim header Accept.
        $exceptions->shouldRenderJsonWhen(function (Request $request, Throwable $e) {
            return $request->is('api/*') || $request->expectsJson();
        });

        // Belum login / token tidak valid -> 401 JSON (bukan redirect ke halaman login)
        $exceptions->render(function (AuthenticationException $e, Request $request) {
            if ($request->is('api/*')) {
                return response()->json(['message' => 'Unauthenticated.'], 401);
            }
        });
    })->create();
