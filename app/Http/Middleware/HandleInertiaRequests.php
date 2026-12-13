<?php

namespace App\Http\Middleware;

use App\Support\PermissionConfig;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * Root view yang dimuat pada kunjungan pertama.
     */
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Props yang dibagikan ke semua halaman Inertia.
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $role = $user?->role;

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role,
                    'toko_id' => $user->toko_id,
                    'toko' => $user->toko?->only(['id', 'nama_toko']),
                ] : null,
            ],
            'permissions' => [
                'actions' => $role ? PermissionConfig::actionsFor($role) : [],
                'menus' => $role ? PermissionConfig::menusFor($role) : ['single' => [], 'groups' => []],
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'warning' => fn () => $request->session()->get('warning'),
            ],
        ];
    }
}
