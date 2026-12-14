<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('board_invitations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('board_id')->constrained()->cascadeOnDelete();
            $table->foreignId('invited_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('email');
            $table->string('token', 64)->unique();
            $table->timestamp('expires_at');
            $table->timestamps();
            $table->unique(['board_id', 'email']);
        });

        Schema::table('board_lists', function (Blueprint $table) {
            $table->string('color', 20)->nullable()->after('name');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('board_invitations');
        Schema::table('board_lists', fn (Blueprint $table) => $table->dropColumn('color'));
    }
};
