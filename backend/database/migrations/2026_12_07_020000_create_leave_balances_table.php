<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('leave_balances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->nullable()->constrained('employees')->nullOnDelete();
            $table->string('leave_type');               // e.g. Vacation Leave, Sick Leave
            $table->decimal('credits', 6, 1)->default(0); // total credits granted per period
            $table->timestamps();

            $table->unique(['employee_id', 'leave_type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('leave_balances');
    }
};
