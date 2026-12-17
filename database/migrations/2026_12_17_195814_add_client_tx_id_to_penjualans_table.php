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
            $table->string('client_tx_id', 80)->nullable()->after('kode_transaksi');
            $table->index('client_tx_id', 'idx_penjualans_client_tx_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('penjualans', function (Blueprint $table) {
            $table->dropIndex('idx_penjualans_client_tx_id');
            $table->dropColumn('client_tx_id');
        });
    }
};
