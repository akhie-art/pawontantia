<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB; // Import Facade DB

class AksiSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Daftar aksi/izin untuk role 'owner'
        $owner_actions = [
            'Tambah Data',
            'View Detail',
            'Edit Data',
            'Hapus Data',
            'Cetak Nota',
        ];
        $kasir_actions = [
            'Tambah Data',
            'Cetak Nota',
        ];


        DB::table('aksis')->insert([
            'role' => 'owner',
            'action_names' => json_encode($owner_actions),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        DB::table('aksis')->insert([
            'role' => 'kasir',
            'action_names' => json_encode($kasir_actions),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }
}
