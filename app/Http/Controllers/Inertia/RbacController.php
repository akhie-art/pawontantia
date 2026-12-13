<?php

namespace App\Http\Controllers\Inertia;

use App\Http\Controllers\Controller;
use App\Models\Aksi;
use App\Models\Menu;
use App\Support\PermissionConfig;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class RbacController extends Controller
{
    public function index()
    {
        $menusByRole = Menu::all()->keyBy('role');
        $aksisByRole = Aksi::all()->keyBy('role');

        $roles = collect($menusByRole->keys())
            ->merge($aksisByRole->keys())
            ->unique()
            ->values()
            ->map(function (string $role) use ($menusByRole, $aksisByRole) {
                return [
                    'role' => $role,
                    'menu_names' => $menusByRole->get($role)?->menu_names ?? [],
                    'action_names' => $aksisByRole->get($role)?->action_names ?? [],
                ];
            });

        return Inertia::render('Pengelolaan/Rbac', [
            'roles' => $roles,
            'availableMenus' => array_keys(PermissionConfig::MENU_MAP),
            'availableActions' => PermissionConfig::MASTER_ACTIONS,
            'availableRoles' => ['owner', 'kasir'],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'role' => 'required|string|in:owner,kasir',
            'menu_names' => 'required|array|min:1',
            'menu_names.*' => 'string',
            'action_names' => 'required|array|min:1',
            'action_names.*' => 'string',
        ], [
            'role.required' => 'Role wajib dipilih.',
            'menu_names.required' => 'Pilih minimal 1 menu.',
            'action_names.required' => 'Pilih minimal 1 aksi.',
        ]);

        DB::transaction(function () use ($validated) {
            Menu::updateOrCreate(
                ['role' => $validated['role']],
                ['menu_names' => array_values(array_unique($validated['menu_names']))]
            );
            Aksi::updateOrCreate(
                ['role' => $validated['role']],
                ['action_names' => array_values(array_unique($validated['action_names']))]
            );
        });

        PermissionConfig::clearCache($validated['role']);

        return redirect()->back()->with('success', 'Konfigurasi RBAC untuk role ' . ucfirst($validated['role']) . ' berhasil disimpan.');
    }

    public function destroy(string $role)
    {
        if ($role === 'owner') {
            return redirect()->back()->with('error', 'Konfigurasi role Owner tidak dapat dihapus.');
        }

        DB::transaction(function () use ($role) {
            Menu::where('role', $role)->delete();
            Aksi::where('role', $role)->delete();
        });

        PermissionConfig::clearCache($role);

        return redirect()->back()->with('success', 'Konfigurasi RBAC untuk role ' . ucfirst($role) . ' berhasil dihapus.');
    }
}
