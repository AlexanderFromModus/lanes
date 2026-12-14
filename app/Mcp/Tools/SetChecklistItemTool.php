<?php

namespace App\Mcp\Tools;

use App\Models\ChecklistItem;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Attributes\Name;
use Laravel\Mcp\Server\Attributes\Title;
use Laravel\Mcp\Server\Tools\Annotations\IsIdempotent;
use RuntimeException;

#[IsIdempotent]
#[Name('set-checklist-item')]
#[Title('Set checklist item')]
#[Description('Tick off a checklist item, or untick it. Item ids come from get-card.')]
class SetChecklistItemTool extends LanesTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'item_id' => ['required', 'integer'],
            'done' => ['required', 'boolean'],
        ]);

        $item = ChecklistItem::with('checklist')->whereKey($data['item_id'])->first();

        if (! $item) {
            throw new RuntimeException("No checklist item with id {$data['item_id']}.");
        }

        // Access is decided by the card's board, like everywhere else.
        $card = $this->card($request, $item->checklist->card_id);
        $item->update(['is_done' => $data['done']]);

        return Response::json(['item' => $item->body, 'done' => $item->is_done, 'card' => $this->summary($card)]);
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'item_id' => $schema->integer()->description('Checklist item id.')->required(),
            'done' => $schema->boolean()->description('true = done, false = not done.')->required(),
        ];
    }
}
