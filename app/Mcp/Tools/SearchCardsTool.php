<?php

namespace App\Mcp\Tools;

use App\Models\Card;
use App\Support\Like;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Attributes\Name;
use Laravel\Mcp\Server\Attributes\Title;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[IsReadOnly]
#[Name('search-cards')]
#[Title('Search cards')]
#[Description('Find cards across all your boards. Filter by text, board, whether they are assigned to you, and due date (overdue, due this week, or any due date). Most urgent first.')]
class SearchCardsTool extends LanesTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'query' => ['sometimes', 'nullable', 'string', 'max:200'],
            'board_id' => ['sometimes', 'nullable', 'integer'],
            'assigned_to_me' => ['sometimes', 'boolean'],
            'due' => ['sometimes', 'nullable', 'in:overdue,this_week,any'],
            'include_completed' => ['sometimes', 'boolean'],
            'limit' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $user = $this->user($request);

        if (! empty($data['board_id'])) {
            $this->board($request, $data['board_id']);
        }

        $cards = Card::query()
            ->whereIn('board_id', $user->boards()->select('boards.id'))
            ->whereNull('archived_at')
            ->when($data['board_id'] ?? null, fn ($q, $id) => $q->where('board_id', $id))
            ->when($data['query'] ?? null, fn ($q, $term) => Like::anyColumn($q, ['title', 'description'], $term))
            ->when($data['assigned_to_me'] ?? false, fn ($q) => $q->whereHas('members', fn ($m) => $m->whereKey($user->id)))
            ->when(($data['due'] ?? null) === 'overdue', fn ($q) => $q->where('due_at', '<', now())->whereNull('completed_at'))
            ->when(($data['due'] ?? null) === 'this_week', fn ($q) => $q->whereBetween('due_at', [now(), now()->addDays(7)]))
            ->when(($data['due'] ?? null) === 'any', fn ($q) => $q->whereNotNull('due_at'))
            ->when(! ($data['include_completed'] ?? false), fn ($q) => $q->whereNull('completed_at'))
            ->orderByRaw('due_at is null, due_at')
            ->latest('updated_at')
            ->limit($data['limit'] ?? 25)
            ->get();

        return Response::json([
            'count' => $cards->count(),
            'cards' => $cards->map(fn (Card $c) => $this->summary($c))->all(),
        ]);
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'query' => $schema->string()->description('Text to find in card titles and descriptions.'),
            'board_id' => $schema->integer()->description('Only this board.'),
            'assigned_to_me' => $schema->boolean()->description('Only cards assigned to you.'),
            'due' => $schema->string()->enum(['overdue', 'this_week', 'any'])->description('overdue = past due and not completed; this_week = due in the next 7 days; any = has a due date.'),
            'include_completed' => $schema->boolean()->description('Include completed cards. Default false.'),
            'limit' => $schema->integer()->min(1)->max(100)->description('Maximum cards to return. Default 25.'),
        ];
    }
}
