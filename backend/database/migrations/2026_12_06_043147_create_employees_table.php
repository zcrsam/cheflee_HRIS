<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('employees', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('ref')->nullable();      // Employee No. / biometric scanner ID
            $table->string('owner')->nullable();    // Position
            $table->string('branch')->nullable();
            $table->string('due')->nullable();      // Date hired
            $table->string('status')->nullable();
            $table->text('notes')->nullable();
            $table->string('dept')->nullable();
            $table->string('birth')->nullable();    // Birth date
            $table->string('contact')->nullable();
            $table->string('emergency')->nullable();
            $table->json('sched')->nullable();      // Per-employee schedule override { in1..out2, split, rest[] }
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('employees');
    }
};
