<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Menu extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'menu_names' => 'array', // Mengubah string JSON menjadi array PHP secara otomatis
    ];
}
