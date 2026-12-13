<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('kategoris', function (Blueprint $table) {
            $table->id();
            $table->string('nama_kategori')->unique();
            $table->string('ikon')->nullable();
            $table->string('keterangan')->nullable();
            $table->timestamps();
        });

        Schema::table('barangs', function (Blueprint $table) {
            $table->foreignId('kategori_id')
                ->nullable()
                ->after('toko_id')
                ->constrained('kategoris')
                ->nullOnDelete();
        });

        Schema::create('pesanans', function (Blueprint $table) {
            $table->id();
            $table->string('kode_pesanan')->unique();
            $table->foreignId('toko_id')->nullable()->constrained('tokos')->nullOnDelete();
            $table->string('nama_pelanggan');
            $table->string('no_telepon')->nullable();
            $table->date('tanggal_acara');
            $table->string('alamat_pengiriman')->nullable();
            $table->text('catatan')->nullable();
            $table->bigInteger('total_harga')->default(0);
            $table->enum('status', ['menunggu', 'diproses', 'siap_saji', 'selesai', 'dibatalkan'])->default('menunggu');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pesanans');
        Schema::table('barangs', function (Blueprint $table) {
            $table->dropConstrainedForeignId('kategori_id');
        });
        Schema::dropIfExists('kategoris');
    }
};
