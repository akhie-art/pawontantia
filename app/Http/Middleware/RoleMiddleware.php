<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Illuminate\Support\Facades\Auth;

class RoleMiddleware
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next, string $role): Response
    {
        // 1. Periksa apakah pengguna sudah login
        if (!Auth::check()) {
            return redirect('login');
        }

        $user = Auth::user();

        // 2. Periksa apakah role pengguna sesuai dengan yang dibutuhkan
        // Asumsi: Model User memiliki kolom 'role'
        if ($user->role !== $role) {
            // Jika role tidak sesuai, berikan respons 403 Forbidden
            // Atau alihkan ke halaman lain
            abort(403, 'Akses Dibatasi. Anda tidak memiliki peran ' . strtoupper($role) . '.');
            // return redirect('/home'); // Opsi redirect
        }

        return $next($request);
    }
}
