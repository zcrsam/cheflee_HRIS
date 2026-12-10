<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LeaveApplication extends Model
{
    protected $fillable = [
        'employee_id', 'title', 'ref', 'owner', 'branch',
        'due', 'days', 'status', 'notes',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }
}
