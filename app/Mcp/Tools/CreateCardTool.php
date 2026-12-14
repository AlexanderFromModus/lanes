<?php

namespace App\Mcp\Tools;

use App\Models\Card;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Attributes\Name;
use Laravel\Mcp\Server\Attributes\Title;

#[Name('create-card')]
#[Title('Create card')]
#[Description('Create a card at the bottom of a list. Optionally set a description, due date, labels (by name) and assignees (by name or email; "me" for yourself).')]
class CreateCardTool extends LanesTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'board_id' => ['required', 'integer'],
            'list' => ['required'],
            'title' => ['required', 'string', 'max:500'],
            'description' => ['sometimes', 'nullable', 'string', 'max:20000'],
            'due_at' => ['sometimes', 'nullable', 'date'],
            'labels' => ['sometimes', 'array', 'max:20'],
            'labels.*' => ['string'],
            'assign' => ['sometimes', 'array', 'max:20'],
            'assign.*' => ['string'],
        ]);

        $board = $this->board($request, $data['board_id']);
        $list = $this->list($board, $data['list']);
        // Resolve names first, so a typo fails before anything is created.
        $labels = $this->labels($board, $data['labels'] ?? []);
        $members = $this->members($request, $board, $data['assign'] ?? []);

        $card = Card::addTo($list, $data['title'], $this->user($request));
        $card->description = $data['description'] ?? null;
        $card->due_at = isset($data['due_at']) ? CarbonImmutable::parse($data['due_at']) : null;
        $card->save();
        $card->labels()->sync($labels->pluck('id'));
        $card->members()->sync($members->pluck('id'));
        $card->touch();

        return Response::json(['created' => $this->summary($card->fresh() ?? $card)]);
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'board_id' => $schema->integer()->description('Board id.')->required(),
            'list' => $schema->string()->description('List name (e.g. "To do") or list id.')->required(),
            'title' => $schema->string()->max(500)->description('Card title.')->required(),
            'description' => $schema->string()->description('Longer description.'),
            'due_at' => $schema->string()->description('Due date/time, ISO 8601 (e.g. 2026-12-18T17:00:00+01:00).'),
            'labels' => $schema->array()->items($schema->string())->description('Label names on this board.'),
            'assign' => $schema->array()->items($schema->string())->description('Board members by name or email; "me" assigns yourself.'),
        ];
    }
}
