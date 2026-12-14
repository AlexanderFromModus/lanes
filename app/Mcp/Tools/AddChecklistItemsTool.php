<?php

namespace App\Mcp\Tools;

use App\Models\Checklist;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Attributes\Name;
use Laravel\Mcp\Server\Attributes\Title;

#[Name('add-checklist-items')]
#[Title('Add checklist items')]
#[Description('Add items to a checklist on a card. Uses the checklist with the given title, creating it if needed (default title "Checklist").')]
class AddChecklistItemsTool extends LanesTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'card_id' => ['required', 'integer'],
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*' => ['string', 'max:500'],
            'checklist' => ['sometimes', 'string', 'max:200'],
        ]);

        $card = $this->card($request, $data['card_id']);
        $title = $data['checklist'] ?? 'Checklist';

        $checklist = $card->checklists()->get()->first(fn (Checklist $c) => strcasecmp($c->title, $title) === 0)
            ?? $card->checklists()->create([
                'title' => $title,
                'position' => (int) $card->checklists()->reorder()->max('position') + 1,
            ]);

        $position = (int) $checklist->items()->reorder()->max('position');

        foreach ($data['items'] as $text) {
            $checklist->items()->create(['body' => $text, 'position' => ++$position]);
        }

        return Response::json(['checklist' => $checklist->title, 'added' => count($data['items']), 'card' => $this->summary($card)]);
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'card_id' => $schema->integer()->description('Card id.')->required(),
            'items' => $schema->array()->items($schema->string())->description('Item texts.')->required(),
            'checklist' => $schema->string()->description('Checklist title. Default "Checklist".'),
        ];
    }
}
