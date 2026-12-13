<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('penjualans', function (Blueprint $table) {
            $table->index('created_at', 'idx_penjualans_created_at');
            $table->index('kode_transaksi', 'idx_penjualans_kode_transaksi');
        });

        Schema::table('uang_keluars', function (Blueprint $table) {
            $table->index('created_at', 'idx_uang_keluars_created_at');
        });

        Schema::table('pesanans', function (Blueprint $table) {
            $table->index('status', 'idx_pesanans_status');
            $table->index('tanggal_acara', 'idx_pesanans_tanggal_acara');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('penjualans', function (Blueprint $table) {
            $table->dropIndex('idx_penjualans_created_at');
            $table->dropIndex('idx_penjualans_kode_transaksi');
        });

        Schema::table('uang_keluars', function (Blueprint $table) {
            $table->dropIndex('idx_uang_keluars_created_at');
        });

        Schema::table('pesanans', function (Blueprint $table) {
            $table->dropIndex('idx_pesanans_status');
            $table->dropIndex('idx_pesanans_tanggal_acara');
        });
    }
};
