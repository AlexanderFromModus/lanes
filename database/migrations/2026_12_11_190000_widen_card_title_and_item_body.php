<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cards', fn (Blueprint $table) => $table->string('title', 500)->change());
        Schema::table('checklist_items', fn (Blueprint $table) => $table->string('body', 500)->change());
    }

    public function down(): void
    {
        Schema::table('cards', fn (Blueprint $table) => $table->string('title')->change());
        Schema::table('checklist_items', fn (Blueprint $table) => $table->string('body')->change());
    }
};
