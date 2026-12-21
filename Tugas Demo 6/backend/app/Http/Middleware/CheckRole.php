<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Pembatas akses berdasarkan role. Pemakaian: ->middleware('role:creator')
 * WAJIB dijalankan SETELAH auth:api (butuh user yang sudah login).
 */
class CheckRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = auth('api')->user();

        if (! $user || ! in_array($user->role, $roles, true)) {
            return response()->json([
                'message' => 'Forbidden. Akses hanya untuk role: '.implode(', ', $roles),
            ], 403);
        }

        return $next($request);
    }
}
