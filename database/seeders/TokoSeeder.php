<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;

class TokoSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        DB::table('tokos')->insert([
            'nama_toko' => 'HANS Food',
            'alamat_toko' => 'Jl. Danyang - Kuwu No.KM 20, Padangan, Panunggalan, Kec. Pulokulon',
            'nomor_toko' => '082329069024',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('tokos')->insert([
            'nama_toko' => 'HANS Fashion',
            'alamat_toko' => 'Jl. Danyang - Kuwu No.KM 20, Padangan, Panunggalan, Kec. Pulokulon',
            'nomor_toko' => '082329069888',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }
}
