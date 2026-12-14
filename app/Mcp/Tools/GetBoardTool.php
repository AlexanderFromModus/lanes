<?php

namespace App\Mcp\Tools;

use App\Models\BoardList;
use App\Models\Card;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Attributes\Name;
use Laravel\Mcp\Server\Attributes\Title;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[IsReadOnly]
#[Name('get-board')]
#[Title('Get board')]
#[Description('Show one board: every list with its cards (title, due date, labels, assignees, checklist progress), in board order.')]
class GetBoardTool extends LanesTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'board_id' => ['required', 'integer'],
            'include_completed' => ['sometimes', 'boolean'],
        ]);

        $board = $this->board($request, $data['board_id']);
        $withDone = $data['include_completed'] ?? true;

        $lists = $board->lists()
            ->with(['cards' => fn ($q) => $q->when(! $withDone, fn ($q) => $q->whereNull('completed_at'))])
            ->get();

        return Response::json([
            'id' => $board->id,
            'name' => $board->name,
            'lists' => $lists->map(fn (BoardList $l) => [
                'id' => $l->id,
                'name' => $l->name,
                'cards' => $l->cards->map(fn (Card $c) => collect($this->summary($c))->except(['board', 'list'])->all())->all(),
            ])->all(),
        ]);
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'board_id' => $schema->integer()->description('Board id, from list-boards.')->required(),
            'include_completed' => $schema->boolean()->description('Include completed cards. Default true.'),
        ];
    }
}
