<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('birthdays', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->unsignedTinyInteger('month');   // 1-12
            $table->unsignedTinyInteger('day')->nullable(); // day of month (null = month only)
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('birthdays');
    }
};
