<?php

namespace App\Mcp\Tools;

use App\Models\Board;
use App\Models\BoardList;
use App\Models\Label;
use App\Models\User;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Attributes\Name;
use Laravel\Mcp\Server\Attributes\Title;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[IsReadOnly]
#[Name('list-boards')]
#[Title('List boards')]
#[Description('List the boards you are a member of, each with its lists (and open card counts), labels and members. Start here to find board ids and list names.')]
class ListBoardsTool extends LanesTool
{
    public function handle(Request $request): Response
    {
        $boards = $this->user($request)->boards()
            ->whereNull('archived_at')
            ->with(['lists' => fn ($q) => $q->withCount(['cards' => fn ($c) => $c->whereNull('completed_at')]), 'labels', 'members'])
            ->orderBy('name')
            ->get();

        return Response::json($boards->map(fn (Board $b) => [
            'id' => $b->id,
            'name' => $b->name,
            'lists' => $b->lists->map(fn (BoardList $l) => ['id' => $l->id, 'name' => $l->name, 'open_cards' => $l->cards_count])->all(),
            'labels' => $b->labels->map(fn (Label $l) => array_filter(['name' => $l->name, 'color' => $l->color]))->all(),
            'members' => $b->members->map(fn (User $u) => ['name' => $u->name, 'email' => $u->email])->all(),
            'url' => route('boards.show', $b),
        ])->all());
    }

    public function schema(JsonSchema $schema): array
    {
        return [];
    }
}
