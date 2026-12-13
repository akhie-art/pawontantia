<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class MenuSeeder extends Seeder
{
    public function run(): void
    {
        $owner_menus = [
            'Dashboard',
            'Kasir',
            'Pengguna',
            'Toko',
            'Kategori',
            'Menu',
            'Pesanan',
            'Penjualan',
            'Hak Akses (RBAC)',
            'Laporan Penjualan',
            'Laporan Faktur Penjualan',
            'Laporan Gudang',
            'Laporan Uang Keluar',
            'Uang Keluar',
        ];

        DB::table('menus')->updateOrInsert(
            ['role' => 'owner'],
            [
                'menu_names' => json_encode($owner_menus),
                'created_at' => now(),
                'updated_at' => now(),
            ]
        );
    }
}
