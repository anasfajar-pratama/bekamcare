<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BekamPoint extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'name',
        'region',
        'indication',
        'description',
        'categories',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'categories' => 'array',
            'is_active' => 'boolean',
        ];
    }
}
