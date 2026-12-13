<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Aksi extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'action_names' => 'array', // Mengubah string JSON menjadi array PHP secara otomatis
    ];
}
