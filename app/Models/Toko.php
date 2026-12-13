<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Toko extends Model
{
    protected $guarded = ['id'];

    public function barang(): HasMany
    {
        return $this->hasMany(Barang::class);
    }

    public function penjualan(): HasMany
    {
        return $this->hasMany(Penjualan::class);
    }

    public function user(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function pembelian(): HasMany
    {
        return $this->hasMany(Pembelian::class);
    }

    public function returJual(): HasMany
    {
        return $this->hasMany(ReturJual::class);
    }

    public function uangKeluar(): HasMany
    {
        return $this->hasMany(UangKeluar::class);
    }
}
