<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;

class PenggunaSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        DB::table('users')->insert([
            'name' => 'Owner', // Field name
            'email' => 'owner@gmail.com', // Field email (ganti dengan email yang valid)
            'password' => Hash::make('123456'), // Field password yang sudah di-hash
            'role' => 'owner', // Field role
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        DB::table('users')->insert([
            'name' => 'Kasir', // Field name
            'email' => 'kasir@gmail.com', // Field email (ganti dengan email yang valid)
            'password' => Hash::make('123456'), // Field password yang sudah di-hash
            'role' => 'kasir', // Field role
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }
}
