<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('leave_applications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->nullable()->constrained('employees')->nullOnDelete();
            $table->string('title');                    // Employee name (snapshot)
            $table->string('ref')->nullable();          // Leave type
            $table->string('owner')->nullable();        // Approver / encoded by
            $table->string('branch')->nullable();
            $table->string('due')->nullable();          // Start date (YYYY-MM-DD)
            $table->unsignedSmallInteger('days')->default(1);
            $table->string('status')->default('Pending'); // Pending / Approved / Rejected / Completed
            $table->text('notes')->nullable();          // Reason
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('leave_applications');
    }
};
