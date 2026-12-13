<?php

namespace App\Support;

use App\Models\Aksi;
use App\Models\Menu;
use Illuminate\Support\Facades\Cache;

/**
 * Menyediakan konfigurasi menu dan aksi berdasarkan role pengguna.
 */
class PermissionConfig
{
    public const MASTER_ACTIONS = [
        ['name' => 'Tambah Data', 'key' => 'create', 'icon' => 'bi-plus-lg', 'color' => 'text-green-600'],
        ['name' => 'Lihat Detail', 'key' => 'view', 'icon' => 'bi-eye', 'color' => 'text-blue-500'],
        ['name' => 'Edit Data', 'key' => 'edit', 'icon' => 'bi-pencil', 'color' => 'text-yellow-600'],
        ['name' => 'Hapus Data', 'key' => 'delete', 'icon' => 'bi-trash', 'color' => 'text-red-600'],
        ['name' => 'Cetak Nota', 'key' => 'print', 'icon' => 'bi-receipt', 'color' => 'text-purple-600'],
    ];

    public const MENU_MAP = [
        'Dashboard' => ['href' => '/dashboard', 'icon' => 'bi-grid-1x2', 'group' => null, 'model' => null],
        'Kasir' => ['href' => '/kasir', 'icon' => 'bi-calculator', 'group' => null, 'model' => 'Penjualan'],
        'Toko' => ['href' => '/toko', 'icon' => 'bi-shop-window', 'group' => null, 'model' => 'Toko'],
        'Kategori' => ['href' => '/kategori', 'icon' => 'bi-tags', 'group' => null, 'model' => 'Kategori'],
        'Menu' => ['href' => '/menu', 'icon' => 'bi-journal-richtext', 'group' => null, 'model' => 'Barang'],
        'Pesanan' => ['href' => '/pesanan', 'icon' => 'bi-clipboard-check', 'group' => null, 'model' => 'Pesanan'],
        'Penjualan' => ['href' => '/penjualan', 'icon' => 'bi-cart', 'group' => null, 'model' => 'Penjualan'],
        'Uang Keluar' => ['href' => '/uang-keluar', 'icon' => 'bi-coin', 'group' => null, 'model' => 'UangKeluar'],
        'Laporan Penjualan' => ['href' => '/laporan-penjualan', 'icon' => 'bi-arrow-right', 'group' => 'Laporan & Analisis', 'model' => null],
        'Laporan Faktur Penjualan' => ['href' => '/laporan-faktur-penjualan', 'icon' => 'bi-arrow-right', 'group' => 'Laporan & Analisis', 'model' => null],
        'Laporan Gudang' => ['href' => '/laporan-gudang', 'icon' => 'bi-arrow-right', 'group' => 'Laporan & Analisis', 'model' => null],
        'Laporan Uang Keluar' => ['href' => '/laporan-uang-keluar', 'icon' => 'bi-arrow-right', 'group' => 'Laporan & Analisis', 'model' => null],
        'Pengguna' => ['href' => '/pengelolaan-pengguna', 'icon' => 'bi-arrow-right', 'group' => 'Pengelolaan Pengguna', 'model' => 'User'],
        'Hak Akses (RBAC)' => ['href' => '/pengelolaan-rbac', 'icon' => 'bi-arrow-right', 'group' => 'Pengelolaan Pengguna', 'model' => 'Menu'],
    ];

    public static function allowedActionNames(string $role): array
    {
        $names = Cache::remember("rbac_aksi_{$role}", 3600, function () use ($role) {
            return Aksi::where('role', $role)->value('action_names') ?? [];
        });

        return array_map(
            fn (string $name) => $name === 'View Detail' ? 'Lihat Detail' : $name,
            $names,
        );
    }

    public static function actionsFor(string $role): array
    {
        $allowed = static::allowedActionNames($role);

        return array_values(array_filter(
            static::MASTER_ACTIONS,
            fn (array $action) => in_array($action['name'], $allowed, true),
        ));
    }

    public static function menusFor(string $role): array
    {
        $allowed = Cache::remember("rbac_menu_{$role}", 3600, function () use ($role) {
            return Menu::where('role', $role)->value('menu_names') ?? [];
        });
        $items = [];

        foreach (static::MENU_MAP as $name => $mapping) {
            if (in_array($name, $allowed, true)) {
                $items[] = array_merge($mapping, ['name' => $name]);
            }
        }

        $single = array_values(array_filter($items, fn (array $item) => $item['group'] === null));
        $groups = [];

        foreach (array_filter($items, fn (array $item) => $item['group'] !== null) as $item) {
            $group = $item['group'];
            $groups[$group] ??= ['name' => $group, 'items' => []];
            $groups[$group]['items'][] = $item;
        }

        return [
            'single' => $single,
            'groups' => array_values($groups),
        ];
    }

    public static function can(string $role, string $actionName): bool
    {
        return in_array($actionName, static::allowedActionNames($role), true);
    }

    public static function clearCache(?string $role = null): void
    {
        $roles = $role ? [$role] : ['owner', 'kasir'];
        foreach ($roles as $r) {
            Cache::forget("rbac_aksi_{$r}");
            Cache::forget("rbac_menu_{$r}");
        }
    }
}
