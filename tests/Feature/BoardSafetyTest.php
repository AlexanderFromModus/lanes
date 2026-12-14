<?php

use App\Mail\BoardInvitationMail;
use App\Models\Attachment;
use App\Models\Board;
use App\Models\BoardInvitation;
use App\Models\Card;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;

function boardWithCard(User $owner): array
{
    $board = Board::createFor($owner, 'Test board');
    $list = $board->lists()->first();
    $card = Card::addTo($list, 'A card', $owner);

    return [$board, $list, $card];
}

function attach(Card $card, User $user, string $name, string $contents, string $mime): Attachment
{
    $path = 'attachments/'.$card->board_id.'/'.$name;
    Storage::disk('local')->put($path, $contents);
    $attachment = new Attachment(['path' => $path, 'name' => $name, 'mime' => $mime, 'size' => strlen($contents)]);
    $attachment->card_id = $card->id;
    $attachment->user_id = $user->id;
    $attachment->save();

    return $attachment;
}

// --- Files -----------------------------------------------------------------

test('an uploaded SVG is served as a sandboxed download, never inline', function () {
    Storage::fake('local');
    $owner = User::factory()->create();
    [, , $card] = boardWithCard($owner);
    $svg = attach($card, $owner, 'x.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', 'image/svg+xml');

    $response = $this->actingAs($owner)->get(route('attachments.show', $svg));

    $response->assertOk();
    expect($response->headers->get('Content-Type'))->toBe('application/octet-stream');
    expect($response->headers->get('Content-Disposition'))->toStartWith('attachment');
    expect($response->headers->get('Content-Security-Policy'))->toContain('sandbox');
});

test('a plain photo still opens inline', function () {
    Storage::fake('local');
    $owner = User::factory()->create();
    [, , $card] = boardWithCard($owner);
    $png = attach($card, $owner, 'p.png', 'png-bytes', 'image/png');

    $response = $this->actingAs($owner)->get(route('attachments.show', $png));

    expect($response->headers->get('Content-Disposition'))->toStartWith('inline');
});

test('deleting a list or a board also deletes its files', function () {
    Storage::fake('local');
    $owner = User::factory()->create();
    [$board, $list, $card] = boardWithCard($owner);
    $file = attach($card, $owner, 'a.txt', 'hello', 'text/plain');

    $this->actingAs($owner)->delete(route('lists.destroy', $list))->assertRedirect();
    Storage::disk('local')->assertMissing($file->path);

    $list2 = $board->lists()->first();
    $file2 = attach(Card::addTo($list2, 'Another', $owner), $owner, 'b.txt', 'hi', 'text/plain');

    $this->actingAs($owner)->delete(route('boards.destroy', $board))->assertRedirect();
    Storage::disk('local')->assertMissing($file2->path);
});

// --- Accounts and membership ---------------------------------------------

test('deleting an account hands shared boards to another member and deletes solo boards', function () {
    $owner = User::factory()->create();
    $member = User::factory()->create();
    $shared = Board::createFor($owner, 'Shared');
    $shared->members()->attach($member->id, ['role' => 'member']);
    $solo = Board::createFor($owner, 'Solo');

    $owner->delete();

    expect($shared->fresh()->user_id)->toBe($member->id);
    expect($shared->fresh()->members()->whereKey($member->id)->first()->pivot->role)->toBe('owner');
    expect(Board::find($solo->id))->toBeNull();
});

test('someone who is not a member cannot touch a board by "leaving" it', function () {
    $owner = User::factory()->create();
    $stranger = User::factory()->create();
    $board = Board::createFor($owner, 'Private');

    $this->actingAs($stranger)
        ->delete(route('boards.members.destroy', [$board, $stranger]))
        ->assertNotFound();
});

test('adding someone who is already on the board does not change their role', function () {
    $owner = User::factory()->create();
    $board = Board::createFor($owner, 'Mine');

    $this->actingAs($owner)
        ->post(route('boards.members.store', $board), ['email' => $owner->email])
        ->assertSessionHasErrors('email');

    expect($board->members()->whereKey($owner->id)->first()->pivot->role)->toBe('owner');
});

// --- Input handling -------------------------------------------------------

test('search treats % and _ as plain characters', function () {
    $owner = User::factory()->create();
    [, $list] = boardWithCard($owner);
    Card::addTo($list, '100% done', $owner);

    $this->actingAs($owner)
        ->get('/dashboard?q=%25')
        ->assertInertia(fn ($page) => $page->has('results', 1)->where('results.0.title', '100% done'));
});

test('reordering lists needs exactly the board\'s own lists', function () {
    $owner = User::factory()->create();
    $board = Board::createFor($owner, 'Lists');
    $ids = $board->lists()->pluck('id')->all();

    $this->actingAs($owner)->put(route('lists.reorder', $board), ['ids' => [$ids[0]]])->assertStatus(422);
    $this->actingAs($owner)->put(route('lists.reorder', $board), ['ids' => array_reverse($ids)])->assertRedirect();
});

test('a 500 character card title is stored in full', function () {
    $owner = User::factory()->create();
    [, , $card] = boardWithCard($owner);

    $this->actingAs($owner)->patch(route('cards.update', $card), ['title' => str_repeat('x', 500)])->assertRedirect();

    expect(strlen($card->fresh()->title))->toBe(500);
});

test('lists can get a colour from the palette, and lose it again', function () {
    $owner = User::factory()->create();
    [, $list] = boardWithCard($owner);

    $this->actingAs($owner)->patch(route('lists.update', $list), ['color' => 'blue'])->assertRedirect();
    expect($list->fresh()->color)->toBe('blue');

    $this->actingAs($owner)->patch(route('lists.update', $list), ['color' => 'not-a-colour'])->assertSessionHasErrors('color');

    $this->actingAs($owner)->patch(route('lists.update', $list), ['color' => null])->assertRedirect();
    expect($list->fresh()->color)->toBeNull();
});

// --- Sign-up and invites ---------------------------------------------------

test('with sign-up closed, strangers cannot register', function () {
    config(['lanes.registration' => false]);

    $this->post(route('register.store'), [
        'name' => 'Stranger', 'email' => 'stranger@example.com',
        'password' => 'password', 'password_confirmation' => 'password',
    ])->assertSessionHasErrors('email');

    expect(User::where('email', 'stranger@example.com')->exists())->toBeFalse();
});

test('inviting an unknown email creates an invite and sends it', function () {
    Mail::fake();
    $owner = User::factory()->create();
    $board = Board::createFor($owner, 'Team');

    $this->actingAs($owner)->post(route('boards.members.store', $board), ['email' => 'New.Person@example.com'])->assertRedirect();

    $invitation = BoardInvitation::first();
    expect($invitation->email)->toBe('new.person@example.com');
    Mail::assertSent(BoardInvitationMail::class);
});

test('an invited person can sign up through the link, even with sign-up closed, and lands on the board', function () {
    config(['lanes.registration' => false]);
    $owner = User::factory()->create();
    $board = Board::createFor($owner, 'Team');
    $invitation = BoardInvitation::issue($board, 'guest@example.com', $owner);

    $this->get(route('invitations.show', $invitation->token))->assertRedirect(route('register'));

    $this->post(route('register.store'), [
        'name' => 'Guest', 'email' => 'guest@example.com',
        'password' => 'password', 'password_confirmation' => 'password',
    ])->assertSessionHasNoErrors();

    $guest = User::where('email', 'guest@example.com')->firstOrFail();
    expect($board->hasMember($guest))->toBeTrue();
    expect(BoardInvitation::count())->toBe(0);
});

test('a logged-in user who opens an invite joins straight away', function () {
    $owner = User::factory()->create();
    $friend = User::factory()->create();
    $board = Board::createFor($owner, 'Team');
    $invitation = BoardInvitation::issue($board, 'whoever@example.com', $owner);

    $this->actingAs($friend)->get(route('invitations.show', $invitation->token))->assertRedirect(route('boards.show', $board));

    expect($board->hasMember($friend))->toBeTrue();
});

test('expired or revoked invites do nothing', function () {
    $owner = User::factory()->create();
    $board = Board::createFor($owner, 'Team');
    $invitation = BoardInvitation::issue($board, 'late@example.com', $owner);
    $invitation->forceFill(['expires_at' => now()->subMinute()])->save();

    $this->get(route('invitations.show', $invitation->token))
        ->assertInertia(fn ($page) => $page->component('auth/invitation-invalid'));
});

test('only the owner can revoke an invite', function () {
    $owner = User::factory()->create();
    $member = User::factory()->create();
    $board = Board::createFor($owner, 'Team');
    $board->members()->attach($member->id, ['role' => 'member']);
    $invitation = BoardInvitation::issue($board, 'x@example.com', $owner);

    $this->actingAs($member)->delete(route('invitations.destroy', $invitation))->assertForbidden();
    $this->actingAs($owner)->delete(route('invitations.destroy', $invitation))->assertRedirect();
    expect(BoardInvitation::count())->toBe(0);
});

test('lanes:user creates a verified account with a one-time password', function () {
    $this->artisan('lanes:user', ['email' => 'ops@example.com', '--name' => 'Ops'])
        ->expectsOutputToContain('Password:')
        ->assertSuccessful();

    $user = User::where('email', 'ops@example.com')->firstOrFail();
    expect($user->name)->toBe('Ops');
    expect($user->email_verified_at)->not->toBeNull();
});

test('avatar uploads keep transparency', function () {
    Storage::fake('public');
    $user = User::factory()->create();
    $image = imagecreatetruecolor(300, 300);
    imagesavealpha($image, true);
    imagefill($image, 0, 0, imagecolorallocatealpha($image, 0, 0, 0, 127));
    $path = tempnam(sys_get_temp_dir(), 'av').'.png';
    imagepng($image, $path);

    $this->actingAs($user)->post('/settings/avatar', ['avatar' => new UploadedFile($path, 'clear.png', 'image/png', null, true)]);

    $stored = imagecreatefromstring(Storage::disk('public')->get($user->refresh()->avatar_path));
    $alpha = (imagecolorat($stored, 10, 10) >> 24) & 0x7F;
    expect($alpha)->toBeGreaterThan(100);
});

test('signing up through an invite for that address skips email verification and opens the board', function () {
    $owner = User::factory()->create();
    $board = Board::createFor($owner, 'Team');
    $invitation = BoardInvitation::issue($board, 'match@example.com', $owner);

    $this->get(route('invitations.show', $invitation->token));
    $this->post(route('register.store'), [
        'name' => 'Match', 'email' => 'match@example.com',
        'password' => 'password', 'password_confirmation' => 'password',
    ])->assertRedirect(route('boards.show', $board));

    expect(User::where('email', 'match@example.com')->first()->hasVerifiedEmail())->toBeTrue();
});
