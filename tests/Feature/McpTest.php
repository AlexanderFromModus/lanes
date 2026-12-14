<?php

use App\Mcp\Servers\LanesServer;
use App\Mcp\Tools\AddChecklistItemsTool;
use App\Mcp\Tools\AddCommentTool;
use App\Mcp\Tools\CreateCardTool;
use App\Mcp\Tools\DeleteCardTool;
use App\Mcp\Tools\GetBoardTool;
use App\Mcp\Tools\GetCardTool;
use App\Mcp\Tools\ListBoardsTool;
use App\Mcp\Tools\MoveCardTool;
use App\Mcp\Tools\SearchCardsTool;
use App\Mcp\Tools\SetChecklistItemTool;
use App\Mcp\Tools\UpdateCardTool;
use App\Models\Board;
use App\Models\Card;
use App\Models\ChecklistItem;
use App\Models\User;

beforeEach(function () {
    $this->me = User::factory()->create(['name' => 'Alexander']);
    $this->sam = User::factory()->create(['name' => 'Sam Teammate', 'email' => 'sam@example.com']);
    $this->board = Board::createFor($this->me, 'Splat Rally');
    $this->board->members()->attach($this->sam->id, ['role' => 'member']);
    $this->board->labels()->first()->update(['name' => 'Bug']);
    $this->todo = $this->board->lists()->where('name', 'To do')->first();
});

test('list-boards only shows boards you are on', function () {
    Board::createFor(User::factory()->create(), 'Somebody else');

    LanesServer::actingAs($this->me)->tool(ListBoardsTool::class)
        ->assertOk()
        ->assertSee('Splat Rally')
        ->assertDontSee('Somebody else');
});

test('create-card resolves list, labels and people by name and returns the card', function () {
    LanesServer::actingAs($this->me)->tool(CreateCardTool::class, [
        'board_id' => $this->board->id,
        'list' => 'to do',
        'title' => 'Fix ramp physics',
        'due_at' => '2026-12-18T17:00:00+01:00',
        'labels' => ['bug'],
        'assign' => ['me', 'sam'],
    ])->assertOk()->assertSee('Fix ramp physics');

    $card = Card::where('title', 'Fix ramp physics')->firstOrFail();
    expect($card->board_list_id)->toBe($this->todo->id);
    expect($card->labels->pluck('name')->all())->toBe(['Bug']);
    expect($card->members->pluck('name')->sort()->values()->all())->toBe(['Alexander', 'Sam Teammate']);
    expect($card->created_by)->toBe($this->me->id);
});

test('a typo in a label name fails clearly and creates nothing', function () {
    LanesServer::actingAs($this->me)->tool(CreateCardTool::class, [
        'board_id' => $this->board->id, 'list' => 'To do', 'title' => 'Nope', 'labels' => ['Bgu'],
    ])->assertHasErrors(['No label "Bgu"']);

    expect(Card::where('title', 'Nope')->exists())->toBeFalse();
});

test('you cannot reach a board you are not on', function () {
    $other = Board::createFor(User::factory()->create(), 'Private');

    LanesServer::actingAs($this->me)->tool(GetBoardTool::class, ['board_id' => $other->id])
        ->assertHasErrors(['No board with id']);
});

test('update, move, comment and checklist tools change the card', function () {
    $card = Card::addTo($this->todo, 'Paint decals', $this->me);
    $server = LanesServer::actingAs($this->me);

    $server->tool(UpdateCardTool::class, ['card_id' => $card->id, 'completed' => true, 'add_labels' => ['Bug']])->assertOk();
    expect($card->fresh()->completed_at)->not->toBeNull();
    expect($card->fresh()->labels)->toHaveCount(1);

    $server->tool(MoveCardTool::class, ['card_id' => $card->id, 'list' => 'Done', 'position' => 'top'])->assertOk();
    expect($card->fresh()->list->name)->toBe('Done');

    $server->tool(AddCommentTool::class, ['card_id' => $card->id, 'text' => 'Shipped'])->assertOk();
    expect($card->comments()->first()->user_id)->toBe($this->me->id);

    $server->tool(AddChecklistItemsTool::class, ['card_id' => $card->id, 'items' => ['Pool decals', 'Cap at 200']])->assertOk();
    $item = ChecklistItem::where('body', 'Pool decals')->firstOrFail();
    $server->tool(SetChecklistItemTool::class, ['item_id' => $item->id, 'done' => true])->assertOk();
    expect($item->fresh()->is_done)->toBeTrue();

    $server->tool(GetCardTool::class, ['card_id' => $card->id])->assertOk()->assertSee(['Shipped', 'Pool decals']);
});

test('search finds overdue cards assigned to you', function () {
    $mine = Card::addTo($this->todo, 'Late thing', $this->me);
    $mine->update(['due_at' => now()->subDay()]);
    $mine->members()->attach($this->me->id);
    Card::addTo($this->todo, 'Not mine', $this->me)->update(['due_at' => now()->subDay()]);

    LanesServer::actingAs($this->me)->tool(SearchCardsTool::class, ['due' => 'overdue', 'assigned_to_me' => true])
        ->assertOk()
        ->assertSee('Late thing')
        ->assertDontSee('Not mine');
});

test('delete-card deletes', function () {
    $card = Card::addTo($this->todo, 'Throwaway', $this->me);

    LanesServer::actingAs($this->me)->tool(DeleteCardTool::class, ['card_id' => $card->id])->assertOk();

    expect(Card::find($card->id))->toBeNull();
});

test('the MCP endpoint needs a token', function () {
    $this->postJson('/mcp', ['jsonrpc' => '2.0', 'id' => 1, 'method' => 'tools/list'])->assertUnauthorized();
});

test('the MCP endpoint lists the tools for a valid token', function () {
    $token = $this->me->createToken('Arthur')->plainTextToken;

    $this->withHeaders(['Authorization' => "Bearer {$token}", 'Accept' => 'application/json, text/event-stream'])
        ->postJson('/mcp', ['jsonrpc' => '2.0', 'id' => 1, 'method' => 'tools/list'])
        ->assertOk()
        ->assertSee('"name":"create-card"', false)
        ->assertDontSee('-tool"', false);
});

test('tokens can be created once-visible and revoked', function () {
    $this->actingAs($this->me)->withSession(['auth.password_confirmed_at' => time()]);

    $this->post('/settings/api-tokens', ['name' => 'Arthur'])->assertRedirect('/settings/api-tokens');
    expect($this->me->tokens()->count())->toBe(1);

    $this->get('/settings/api-tokens')->assertInertia(fn ($page) => $page
        ->component('settings/api-tokens')
        ->where('tokens.0.name', 'Arthur'));

    $this->delete('/settings/api-tokens/'.$this->me->tokens()->first()->id)->assertRedirect();
    expect($this->me->tokens()->count())->toBe(0);
});

test('you cannot revoke someone else\'s token', function () {
    $theirs = $this->sam->createToken('Theirs');

    $this->actingAs($this->me)->delete('/settings/api-tokens/'.$theirs->accessToken->id);

    expect($this->sam->tokens()->count())->toBe(1);
});
