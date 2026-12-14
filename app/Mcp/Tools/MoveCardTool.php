<?php

namespace App\Mcp\Tools;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Attributes\Name;
use Laravel\Mcp\Server\Attributes\Title;

#[Name('move-card')]
#[Title('Move card')]
#[Description('Move a card to another list on the same board: to the top, the bottom (default) or a zero-based position.')]
class MoveCardTool extends LanesTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'card_id' => ['required', 'integer'],
            'list' => ['required'],
            'position' => ['sometimes'],
        ]);

        $card = $this->card($request, $data['card_id']);
        $list = $this->list($card->board, $data['list']);
        $position = $data['position'] ?? 'bottom';

        $index = match (true) {
            $position === 'top' => 0,
            is_numeric($position) => max(0, (int) $position),
            default => PHP_INT_MAX,
        };

        $card->moveTo($list, $index);
        $card->touch();

        return Response::json(['moved' => $this->summary($card->fresh() ?? $card)]);
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'card_id' => $schema->integer()->description('Card id.')->required(),
            'list' => $schema->string()->description('Target list name or id.')->required(),
            'position' => $schema->string()->description('"top", "bottom" (default) or a zero-based index.'),
        ];
    }
}
