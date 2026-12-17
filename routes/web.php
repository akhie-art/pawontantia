<?php

use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Inertia\BarangController;
use App\Models\Barang;
use App\Models\Kategori;
use App\Http\Controllers\Inertia\DashboardController;
use App\Http\Controllers\Inertia\KasirController;
use App\Http\Controllers\Inertia\KategoriController;
use App\Http\Controllers\Inertia\LaporanFakturPenjualanController;
use App\Http\Controllers\Inertia\LaporanGudangController;
use App\Http\Controllers\Inertia\LaporanPenjualanController;
use App\Http\Controllers\Inertia\LaporanUangKeluarController;
use App\Http\Controllers\Inertia\PenjualanController;
use App\Http\Controllers\Inertia\PesananController;
use App\Http\Controllers\Inertia\RbacController;
use App\Http\Controllers\Inertia\TokoController;
use App\Http\Controllers\Inertia\UangKeluarController;
use App\Http\Controllers\Inertia\UserController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/login', [LoginController::class, 'showLoginForm'])->name('login');
Route::post('/login', [LoginController::class, 'login'])->name('login.post');
Route::post('/logout', [LoginController::class, 'logout'])->name('logout');

Route::middleware(['auth'])->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard.index');

    // Kasir (POS)
    Route::get('/kasir', [KasirController::class, 'index'])->name('kasir.index');
    Route::post('/kasir', [KasirController::class, 'store'])->name('kasir.store');
    Route::post('/kasir/sync-offline', [KasirController::class, 'syncOffline'])->name('kasir.sync-offline');
    Route::post('/kasir/print-thermal', [KasirController::class, 'printThermal'])->name('kasir.print-thermal');

    // Master Data: Toko / Cabang Dapur
    Route::get('/toko', [TokoController::class, 'index'])->name('toko.index');
    Route::post('/toko', [TokoController::class, 'store'])->name('toko.store');
    Route::put('/toko/{toko}', [TokoController::class, 'update'])->name('toko.update');
    Route::delete('/toko/{toko}', [TokoController::class, 'destroy'])->name('toko.destroy');
    Route::post('/toko/bulk-delete', [TokoController::class, 'bulkDestroy'])->name('toko.bulk-destroy');

    // Master Data: Kategori
    Route::get('/kategori', [KategoriController::class, 'index'])->name('kategori.index');
    Route::post('/kategori', [KategoriController::class, 'store'])->name('kategori.store');
    Route::put('/kategori/{kategori}', [KategoriController::class, 'update'])->name('kategori.update');
    Route::delete('/kategori/{kategori}', [KategoriController::class, 'destroy'])->name('kategori.destroy');
    Route::post('/kategori/bulk-delete', [KategoriController::class, 'bulkDestroy'])->name('kategori.bulk-destroy');

    // Master Data: Menu Catering (tabel barangs)
    Route::redirect('/barang', '/menu');
    Route::get('/menu', [BarangController::class, 'index'])->name('menu.index');
    Route::post('/menu', [BarangController::class, 'store'])->name('menu.store');
    Route::put('/menu/{barang}', [BarangController::class, 'update'])->name('menu.update');
    Route::delete('/menu/{barang}', [BarangController::class, 'destroy'])->name('menu.destroy');
    Route::post('/menu/bulk-delete', [BarangController::class, 'bulkDestroy'])->name('menu.bulk-destroy');

    // Pesanan Catering
    Route::get('/pesanan', [PesananController::class, 'index'])->name('pesanan.index');
    Route::post('/pesanan', [PesananController::class, 'store'])->name('pesanan.store');
    Route::put('/pesanan/{pesanan}', [PesananController::class, 'update'])->name('pesanan.update');
    Route::patch('/pesanan/{pesanan}/status', [PesananController::class, 'updateStatus'])->name('pesanan.update-status');
    Route::delete('/pesanan/{pesanan}', [PesananController::class, 'destroy'])->name('pesanan.destroy');
    Route::post('/pesanan/bulk-delete', [PesananController::class, 'bulkDestroy'])->name('pesanan.bulk-destroy');

    // Transaksi: Penjualan / Pesanan Catering
    Route::get('/penjualan', [PenjualanController::class, 'index'])->name('penjualan.index');
    Route::post('/penjualan', [PenjualanController::class, 'store'])->name('penjualan.store');
    Route::delete('/penjualan/{penjualan}', [PenjualanController::class, 'destroy'])->name('penjualan.destroy');
    Route::post('/penjualan/bulk-delete', [PenjualanController::class, 'bulkDestroy'])->name('penjualan.bulk-destroy');

    // Operasional: Uang Keluar
    Route::get('/uang-keluar', [UangKeluarController::class, 'index'])->name('uang-keluar.index');
    Route::post('/uang-keluar', [UangKeluarController::class, 'store'])->name('uang-keluar.store');
    Route::put('/uang-keluar/{uangKeluar}', [UangKeluarController::class, 'update'])->name('uang-keluar.update');
    Route::delete('/uang-keluar/{uangKeluar}', [UangKeluarController::class, 'destroy'])->name('uang-keluar.destroy');
    Route::post('/uang-keluar/bulk-delete', [UangKeluarController::class, 'bulkDestroy'])->name('uang-keluar.bulk-destroy');

    // Laporan & PDF
    Route::get('/laporan-penjualan', [LaporanPenjualanController::class, 'index'])->name('laporan-penjualan.index');
    Route::get('/laporan-penjualan/pdf', [LaporanPenjualanController::class, 'exportPdf'])->name('laporan-penjualan.pdf');

    Route::get('/laporan-faktur-penjualan', [LaporanFakturPenjualanController::class, 'index'])->name('laporan-faktur-penjualan.index');
    Route::get('/laporan-faktur-penjualan/pdf', [LaporanFakturPenjualanController::class, 'exportPdf'])->name('laporan-faktur-penjualan.pdf');

    Route::get('/laporan-gudang', [LaporanGudangController::class, 'index'])->name('laporan-gudang.index');
    Route::get('/laporan-gudang/pdf', [LaporanGudangController::class, 'exportPdf'])->name('laporan-gudang.pdf');

    Route::get('/laporan-uang-keluar', [LaporanUangKeluarController::class, 'index'])->name('laporan-uang-keluar.index');
    Route::get('/laporan-uang-keluar/pdf', [LaporanUangKeluarController::class, 'exportPdf'])->name('laporan-uang-keluar.pdf');
});

Route::middleware(['auth', 'role:owner'])->group(function () {
    Route::get('/pengelolaan-pengguna', [UserController::class, 'index'])->name('pengelolaan-pengguna.index');
    Route::post('/pengelolaan-pengguna', [UserController::class, 'store'])->name('pengelolaan-pengguna.store');
    Route::put('/pengelolaan-pengguna/{user}', [UserController::class, 'update'])->name('pengelolaan-pengguna.update');
    Route::delete('/pengelolaan-pengguna/{user}', [UserController::class, 'destroy'])->name('pengelolaan-pengguna.destroy');
    Route::post('/pengelolaan-pengguna/bulk-delete', [UserController::class, 'bulkDestroy'])->name('pengelolaan-pengguna.bulk-destroy');

    Route::get('/pengelolaan-rbac', [RbacController::class, 'index'])->name('pengelolaan-rbac.index');
    Route::post('/pengelolaan-rbac', [RbacController::class, 'store'])->name('pengelolaan-rbac.store');
    Route::delete('/pengelolaan-rbac/{role}', [RbacController::class, 'destroy'])->name('pengelolaan-rbac.destroy');
    Route::redirect('/pengelolaan-menu', '/pengelolaan-rbac');
    Route::redirect('/pengelolaan-aksi', '/pengelolaan-rbac');
});

Route::get('/', function () {
    $menus = Barang::with(['kategori', 'toko'])
        ->orderBy('id', 'desc')
        ->limit(12)
        ->get()
        ->map(fn($b) => [
            'id' => $b->id,
            'name' => $b->nama_barang,
            'price' => (int) $b->harga_jual,
            'stock' => (int) $b->stok_barang,
            'toko_id' => $b->toko_id,
            'category_id' => $b->kategori_id ? (string) $b->kategori_id : null,
            'badge' => $b->kategori?->nama_kategori ?? $b->toko?->nama_toko ?? 'Menu Catering',
            'image' => $b->gambar ? '/storage/' . $b->gambar : null,
        ]);

    $categories = Kategori::orderBy('nama_kategori')
        ->get(['id', 'nama_kategori'])
        ->map(fn($k) => [
            'id' => (string) $k->id,
            'name' => $k->nama_kategori,
        ]);

    $tokos = \App\Models\Toko::orderBy('nama_toko')->get(['id', 'nama_toko']);

    return Inertia::render('Landing', [
        'menus' => $menus,
        'categories' => $categories,
        'tokos' => $tokos,
    ]);
})->name('landing');

Route::post('/pesanan-publik', [PesananController::class, 'storePublic'])->name('pesanan.store-public');
//halo