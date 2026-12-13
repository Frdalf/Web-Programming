<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    /** POST /api/auth/register -> role selalu 'user' (default kolom), input "role" diabaikan */
    public function register(Request $request)
    {
        $data = $request->validate([
            'name'     => ['required', 'string', 'max:255'],
            'email'    => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', Password::min(8)],
        ]);

        // hanya name/email/password yang masuk ($fillable); "role" dari request tidak pernah dipakai
        $user = User::create($data);
        $token = auth('api')->login($user);

        return response()->json([
            'message' => 'Registrasi berhasil',
            'user'    => $this->userData($user->refresh()),
            'token'   => $token,
        ], 201);
    }

    /** POST /api/auth/login */
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email'    => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! $token = auth('api')->attempt($credentials)) {
            return response()->json(['message' => 'Email atau password salah'], 401);
        }

        return response()->json([
            'message' => 'Login berhasil',
            'user'    => $this->userData(auth('api')->user()),
            'token'   => $token,
        ]);
    }

    /** GET /api/auth/me */
    public function me()
    {
        return response()->json(['user' => $this->userData(auth('api')->user())]);
    }

    /** POST /api/auth/logout -> token masuk blacklist, tidak bisa dipakai lagi */
    public function logout()
    {
        auth('api')->logout();

        return response()->json(['message' => 'Logout berhasil']);
    }

    private function userData(User $user): array
    {
        return $user->only(['id', 'name', 'email', 'role', 'created_at']);
    }
}
