<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            \Database\Seeders\PenggunaSeeder::class,
            \Database\Seeders\MenuSeeder::class,
            \Database\Seeders\AksiSeeder::class,
            \Database\Seeders\TokoSeeder::class,
            // \Database\Seeders\BarangSeeder::class,
        ]);
    }
}
