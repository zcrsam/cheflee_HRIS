<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Employee extends Model
{
    protected $fillable = [
        'title', 'ref', 'owner', 'branch', 'due', 'status',
        'notes', 'dept', 'birth', 'contact', 'emergency', 'sched',
    ];

    protected function casts(): array
    {
        return ['sched' => 'array'];
    }
}
