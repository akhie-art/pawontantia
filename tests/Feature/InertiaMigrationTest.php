<?php

namespace Tests\Feature;

use App\Models\Barang;
use App\Models\Toko;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class InertiaMigrationTest extends TestCase
{
    use RefreshDatabase;

    private function createOwner(): User
    {
        return User::create([
            'name' => 'Owner Test',
            'email' => 'owner@test.com',
            'password' => bcrypt('password'),
            'role' => 'owner',
            'toko_id' => null,
        ]);
    }

    private function createKasir(Toko $toko): User
    {
        return User::create([
            'name' => 'Kasir Test',
            'email' => 'kasir@test.com',
            'password' => bcrypt('password'),
            'role' => 'kasir',
            'toko_id' => $toko->id,
        ]);
    }

    public function test_owner_can_render_all_inertia_pages(): void
    {
        $owner = $this->createOwner();

        $pages = [
            '/dashboard' => 'Dashboard',
            '/kasir' => 'Kasir',
            '/toko' => 'Toko',
            '/kategori' => 'Kategori',
            '/menu' => 'Menu',
            '/pesanan' => 'Pesanan',
            '/penjualan' => 'Penjualan',
            '/uang-keluar' => 'UangKeluar',
            '/laporan-penjualan' => 'Laporan/LaporanPenjualan',
            '/laporan-faktur-penjualan' => 'Laporan/LaporanFakturPenjualan',
            '/laporan-gudang' => 'Laporan/LaporanGudang',
            '/laporan-uang-keluar' => 'Laporan/LaporanUangKeluar',
            '/pengelolaan-pengguna' => 'Pengelolaan/Pengguna',
            '/pengelolaan-rbac' => 'Pengelolaan/Rbac',
        ];

        foreach ($pages as $url => $component) {
            $response = $this->actingAs($owner)->get($url);
            $response->assertStatus(200);
            $response->assertInertia(fn ($page) => $page->component($component));
        }

        // Retur & Pembelian routes are removed
        $this->actingAs($owner)->get('/retur-jual')->assertStatus(404);
        $this->actingAs($owner)->get('/retur-beli')->assertStatus(404);
        $this->actingAs($owner)->get('/pembelian')->assertStatus(404);
    }

    public function test_kasir_cannot_access_owner_pengelolaan_routes(): void
    {
        $toko = Toko::create([
            'nama_toko' => 'Dapur Utama',
            'alamat_toko' => 'Jl. Merdeka No. 1',
            'nomor_toko' => '081234567890',
        ]);
        $kasir = $this->createKasir($toko);

        $this->actingAs($kasir)->get('/pengelolaan-pengguna')->assertStatus(403);
        $this->actingAs($kasir)->get('/pengelolaan-rbac')->assertStatus(403);
        $this->actingAs($kasir)->get('/dashboard')
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page->component('Dashboard')->where('isKasir', true));
    }

    public function test_penjualan_updates_stock_accurately(): void
    {
        $owner = $this->createOwner();
        $toko = Toko::create([
            'nama_toko' => 'Dapur Cabang',
            'alamat_toko' => 'Jl. Sudirman No. 2',
            'nomor_toko' => '081298765432',
        ]);

        $menu = Barang::create([
            'toko_id' => $toko->id,
            'kode_barang' => 1001,
            'nama_barang' => 'Nasi Kotak Ayam Bakar',
            'harga_beli' => '20000',
            'harga_jual' => '30000',
            'stok_barang' => '15',
        ]);

        // Penjualan -3 -> porsi = 12
        $this->actingAs($owner)->post('/penjualan', [
            'toko_id' => $toko->id,
            'nama_pelanggan' => 'Budi',
            'uang_customer' => 100000,
            'diskon' => 0,
            'items' => [
                ['barang_id' => $menu->id, 'jumlah_barang' => 3],
            ],
        ])->assertRedirect();

        $this->assertEquals(12, (int) $menu->fresh()->stok_barang);
    }

    public function test_kasir_pos_checkout_creates_transaction_and_deducts_stock(): void
    {
        $toko = Toko::create([
            'nama_toko' => 'Dapur Kasir',
            'alamat_toko' => 'Jl. Asia Afrika No. 10',
            'nomor_toko' => '081211112222',
        ]);
        $kasir = $this->createKasir($toko);
        $menu = Barang::create([
            'toko_id' => $toko->id,
            'kode_barang' => 2001,
            'nama_barang' => 'Paket Tumpeng Mini',
            'harga_beli' => '35000',
            'harga_jual' => '50000',
            'stok_barang' => '20',
        ]);

        $response = $this->actingAs($kasir)->post('/kasir', [
            'nama_pelanggan' => 'Siti',
            'uang_customer' => 100000,
            'diskon' => 5000,
            'items' => [
                ['barang_id' => $menu->id, 'jumlah_barang' => 2],
            ],
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('receipt');
        $this->assertEquals(18, (int) $menu->fresh()->stok_barang);
    }

    public function test_owner_can_upload_menu_image(): void
    {
        Storage::fake('public');
        $owner = $this->createOwner();
        $toko = Toko::create([
            'nama_toko' => 'Dapur Utama',
            'alamat_toko' => 'Jl. Merdeka No. 1',
            'nomor_toko' => '081234567890',
        ]);

        $file = UploadedFile::fake()->image('nasi-liwet.jpg');

        $response = $this->actingAs($owner)->post('/menu', [
            'kode_barang' => 'MN-001',
            'nama_barang' => 'Nasi Liwet Komplit',
            'gambar' => $file,
            'harga_beli' => 25000,
            'harga_jual' => 40000,
            'stok_barang' => 30,
            'toko_id' => $toko->id,
        ]);

        $response->assertRedirect();
        $menu = Barang::where('kode_barang', 'MN-001')->firstOrFail();
        $this->assertNotNull($menu->gambar);
        Storage::disk('public')->assertExists($menu->gambar);
    }

    public function test_public_landing_order_enters_portal_pesanan(): void
    {
        $toko = Toko::create([
            'nama_toko' => 'Dapur Landing',
            'alamat_toko' => 'Jl. Nusantara No. 5',
            'nomor_toko' => '081299998888',
        ]);
        $menu = Barang::create([
            'toko_id' => $toko->id,
            'kode_barang' => 3001,
            'nama_barang' => 'Tumpeng Nusantara',
            'harga_beli' => '100000',
            'harga_jual' => '150000',
            'stok_barang' => '10',
        ]);

        $response = $this->postJson('/pesanan-publik', [
            'nama_pelanggan' => 'Ibu Rina',
            'no_telepon' => '081234567899',
            'tanggal_acara' => now()->addDays(2)->format('Y-m-d'),
            'alamat_pengiriman' => 'Jl. Melati No. 12',
            'catatan' => 'Tidak terlalu pedas',
            'items' => [
                ['id' => $menu->id, 'qty' => 2],
            ],
        ]);

        $response->assertCreated();
        $response->assertJsonPath('pesanan.total_harga', 300000);

        $this->assertDatabaseHas('pesanans', [
            'toko_id' => $toko->id,
            'nama_pelanggan' => 'Ibu Rina',
            'no_telepon' => '081234567899',
            'catatan' => 'Tidak terlalu pedas',
            'total_harga' => 300000,
            'status' => 'menunggu',
        ]);
    }

    public function test_owner_can_export_all_report_pdfs(): void
    {
        $owner = $this->createOwner();
        $toko = Toko::create([
            'nama_toko' => 'Dapur PDF',
            'alamat_toko' => 'Jl. Merdeka No. 2',
            'nomor_toko' => '081234567891',
        ]);
        $menu = Barang::create([
            'toko_id' => $toko->id,
            'kode_barang' => 4001,
            'nama_barang' => 'Nasi Kuning Box',
            'harga_beli' => '20000',
            'harga_jual' => '35000',
            'stok_barang' => '25',
        ]);

        \App\Models\Penjualan::create([
            'kode_transaksi' => 'TRX-PDF-001',
            'toko_id' => $toko->id,
            'barang_id' => $menu->id,
            'nama_pelanggan' => 'Budi',
            'harga_barang' => 35000,
            'jumlah_barang' => 2,
            'total_harga' => 70000,
            'uang_customer' => 100000,
            'kembalian' => 30000,
            'diskon' => 0,
        ]);

        \App\Models\UangKeluar::create([
            'toko_id' => $toko->id,
            'keterangan' => 'Belanja sayur',
            'jumlah_keluar' => 50000,
        ]);

        foreach ([
            '/laporan-penjualan/pdf',
            '/laporan-faktur-penjualan/pdf',
            '/laporan-gudang/pdf',
            '/laporan-uang-keluar/pdf',
        ] as $url) {
            $this->actingAs($owner)->get($url)->assertOk();
        }
    }

    public function test_kasir_offline_sync_creates_transactions_and_prevents_duplicates(): void
    {
        $toko = Toko::create([
            'nama_toko' => 'Dapur Offline',
            'alamat_toko' => 'Jl. Keliling Wirosari',
            'nomor_toko' => '088290085663',
        ]);
        $kasir = User::create([
            'name' => 'Kasir Offline',
            'email' => 'kasir-offline@example.com',
            'password' => bcrypt('password'),
            'role' => 'kasir',
            'toko_id' => $toko->id,
        ]);

        $menu = Barang::create([
            'toko_id' => $toko->id,
            'kode_barang' => 'OFF01',
            'nama_barang' => 'Nasi Soto',
            'harga_beli' => '5000',
            'harga_jual' => '10000',
            'stok_barang' => '15',
        ]);

        $payload = [
            'transactions' => [
                [
                    'client_tx_id' => 'off-uuid-001',
                    'kode_transaksi' => 'TRX-20261217-ABC12',
                    'nama_pelanggan' => 'Ibu Sari',
                    'uang_customer' => 25000,
                    'diskon' => 0,
                    'metode_pembayaran' => 'Tunai',
                    'client_created_at' => '2026-12-17T14:00:00.000Z',
                    'items' => [
                        ['barang_id' => $menu->id, 'jumlah_barang' => 2],
                    ],
                ],
            ],
        ];

        $res1 = $this->actingAs($kasir)->postJson('/kasir/sync-offline', $payload);
        $res1->assertOk()->assertJsonPath('results.0.status', 'synced');

        $this->assertEquals(13, (int) $menu->fresh()->stok_barang);
        $this->assertDatabaseHas('penjualans', [
            'client_tx_id' => 'off-uuid-001',
            'kode_transaksi' => 'TRX-20261217-ABC12',
            'total_harga' => '20000',
            'created_at' => '2026-12-17 21:00:00',
        ]);

        // Re-sending same client_tx_id must be idempotent and not deduct stock twice
        $res2 = $this->actingAs($kasir)->postJson('/kasir/sync-offline', $payload);
        $res2->assertOk()
            ->assertJsonPath('results.0.status', 'synced')
            ->assertJsonPath('results.0.duplicate', true);

        $this->assertEquals(13, (int) $menu->fresh()->stok_barang);
        $this->assertEquals(1, \App\Models\Penjualan::where('client_tx_id', 'off-uuid-001')->count());
    }
}
