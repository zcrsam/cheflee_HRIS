<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Birthday extends Model
{
    protected $fillable = ['name', 'month', 'day'];

    protected function casts(): array
    {
        return ['month' => 'integer', 'day' => 'integer'];
    }
}
