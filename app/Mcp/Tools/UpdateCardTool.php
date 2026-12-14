<?php

namespace App\Mcp\Tools;

use Carbon\CarbonImmutable;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Attributes\Name;
use Laravel\Mcp\Server\Attributes\Title;
use Laravel\Mcp\Server\Tools\Annotations\IsIdempotent;

#[IsIdempotent]
#[Name('update-card')]
#[Title('Update card')]
#[Description('Change a card: title, description, due date (null clears it), completed, and add or remove labels and assignees. Only the fields you pass change.')]
class UpdateCardTool extends LanesTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'card_id' => ['required', 'integer'],
            'title' => ['sometimes', 'string', 'max:500'],
            'description' => ['sometimes', 'nullable', 'string', 'max:20000'],
            'due_at' => ['sometimes', 'nullable', 'date'],
            'completed' => ['sometimes', 'boolean'],
            'add_labels' => ['sometimes', 'array'],
            'add_labels.*' => ['string'],
            'remove_labels' => ['sometimes', 'array'],
            'remove_labels.*' => ['string'],
            'assign' => ['sometimes', 'array'],
            'assign.*' => ['string'],
            'unassign' => ['sometimes', 'array'],
            'unassign.*' => ['string'],
        ]);

        $card = $this->card($request, $data['card_id']);
        $board = $card->board;

        // Resolve every name first, so a typo changes nothing.
        $addLabels = $this->labels($board, $data['add_labels'] ?? []);
        $removeLabels = $this->labels($board, $data['remove_labels'] ?? []);
        $assign = $this->members($request, $board, $data['assign'] ?? []);
        $unassign = $this->members($request, $board, $data['unassign'] ?? []);

        if (array_key_exists('title', $data)) {
            $card->title = $data['title'];
        }

        if (array_key_exists('description', $data)) {
            $card->description = $data['description'];
        }

        if (array_key_exists('due_at', $data)) {
            $card->due_at = $data['due_at'] ? CarbonImmutable::parse($data['due_at']) : null;
        }

        if (array_key_exists('completed', $data)) {
            $card->completed_at = $data['completed'] ? ($card->completed_at ?? now()) : null;
        }

        $card->save();
        $card->labels()->syncWithoutDetaching($addLabels->pluck('id'));
        $card->labels()->detach($removeLabels->pluck('id'));
        $card->members()->syncWithoutDetaching($assign->pluck('id'));
        $card->members()->detach($unassign->pluck('id'));
        $card->touch();

        return Response::json(['updated' => $this->summary($card->fresh() ?? $card)]);
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'card_id' => $schema->integer()->description('Card id.')->required(),
            'title' => $schema->string()->max(500),
            'description' => $schema->string()->nullable(),
            'due_at' => $schema->string()->nullable()->description('ISO 8601 date/time, or null to remove the due date.'),
            'completed' => $schema->boolean()->description('Mark the card done (true) or not done (false).'),
            'add_labels' => $schema->array()->items($schema->string())->description('Label names to add.'),
            'remove_labels' => $schema->array()->items($schema->string())->description('Label names to remove.'),
            'assign' => $schema->array()->items($schema->string())->description('Members to assign, by name or email; "me" for yourself.'),
            'unassign' => $schema->array()->items($schema->string())->description('Members to unassign.'),
        ];
    }
}
