<?php

use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('a user can upload a profile photo, stored as a 256px square', function () {
    Storage::fake('public');
    $user = User::factory()->create();

    $this->actingAs($user)
        ->post('/settings/avatar', ['avatar' => UploadedFile::fake()->image('me.jpg', 800, 600)])
        ->assertRedirect();

    $user->refresh();
    expect($user->avatar_path)->not->toBeNull();
    Storage::disk('public')->assertExists($user->avatar_path);

    [$width, $height] = getimagesizefromstring(Storage::disk('public')->get($user->avatar_path));
    expect([$width, $height])->toBe([256, 256]);
    expect($user->avatar)->toContain('/storage/avatars/');
});

test('replacing and removing a photo cleans up the old file', function () {
    Storage::fake('public');
    $user = User::factory()->create();

    $this->actingAs($user)->post('/settings/avatar', ['avatar' => UploadedFile::fake()->image('a.png', 300, 300)]);
    $first = $user->refresh()->avatar_path;

    $this->actingAs($user)->post('/settings/avatar', ['avatar' => UploadedFile::fake()->image('b.png', 300, 300)]);
    Storage::disk('public')->assertMissing($first);

    $this->actingAs($user)->delete('/settings/avatar')->assertRedirect();
    expect($user->refresh()->avatar_path)->toBeNull();
    expect(Storage::disk('public')->allFiles('avatars'))->toBeEmpty();
});

test('non-images are refused', function () {
    Storage::fake('public');
    $user = User::factory()->create();

    $this->actingAs($user)
        ->post('/settings/avatar', ['avatar' => UploadedFile::fake()->create('notes.pdf', 10, 'application/pdf')])
        ->assertSessionHasErrors('avatar');

    expect($user->refresh()->avatar_path)->toBeNull();
});
