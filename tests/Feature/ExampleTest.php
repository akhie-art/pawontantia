<?php

namespace Tests\Feature;

use App\Models\Barang;
use App\Models\Kategori;
use App\Models\Toko;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ExampleTest extends TestCase
{
    use RefreshDatabase;

    public function test_root_renders_landing_page_with_database_menus(): void
    {
        $toko = Toko::create([
            'nama_toko' => 'Dapur Utama',
            'alamat_toko' => 'Jl. Senopati',
            'nomor_toko' => '081234567890',
        ]);
        $kategori = Kategori::create(['nama_kategori' => 'Nasi Kotak']);
        Barang::create([
            'toko_id' => $toko->id,
            'kategori_id' => $kategori->id,
            'kode_barang' => 3001,
            'nama_barang' => 'Nasi Kotak Rendang',
            'harga_beli' => '25000',
            'harga_jual' => '45000',
            'stok_barang' => '50',
        ]);

        $response = $this->get('/');

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Landing')
            ->has('menus', 1)
            ->where('menus.0.name', 'Nasi Kotak Rendang')
            ->has('categories', 1)
        );
    }

    public function test_dashboard_redirects_to_login_when_unauthenticated(): void
    {
        $response = $this->get('/dashboard');

        $response->assertRedirect('/login');
    }

    public function test_login_page_renders_inertia_component(): void
    {
        $response = $this->get('/login');

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page->component('Auth/Login'));
    }
}
