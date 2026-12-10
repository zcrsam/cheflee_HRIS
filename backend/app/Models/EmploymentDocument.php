<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmploymentDocument extends Model
{
    protected $fillable = [
        'employee_id', 'section', 'title', 'ref', 'idno',
        'owner', 'branch', 'due', 'status', 'notes',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }
}
