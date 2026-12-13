<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UangKeluar extends Model
{
    protected $guarded = ['id'];

    public function toko(): BelongsTo
    {
        return $this->belongsTo(Toko::class);
    }
}
