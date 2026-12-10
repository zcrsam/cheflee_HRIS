<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('employment_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->nullable()->constrained('employees')->nullOnDelete();
            $table->string('section')->default('doc');   // 'gov' = government IDs, 'doc' = other documents
            $table->string('title');                     // Employee name (snapshot)
            $table->string('ref')->nullable();           // ID type (SSS/PhilHealth/...) or requirement
            $table->string('idno')->nullable();          // ID / contract number
            $table->string('owner')->nullable();         // Handled by
            $table->string('branch')->nullable();
            $table->string('due')->nullable();           // Expiry / due date
            $table->string('status')->default('Pending');
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('employment_documents');
    }
};
