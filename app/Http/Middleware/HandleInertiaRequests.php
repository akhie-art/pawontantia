<?php

namespace App\Http\Middleware;

use App\Models\Toko;
use App\Support\PermissionConfig;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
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
                    'toko' => $user->toko_id
                        ? Cache::remember("toko_summary_{$user->toko_id}", 600, fn () => Toko::select(['id', 'nama_toko'])->find($user->toko_id)?->toArray())
                        : null,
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
