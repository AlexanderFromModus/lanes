<?php

namespace App\Mcp\Tools;

use App\Models\Checklist;
use App\Models\ChecklistItem;
use App\Models\Comment;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Attributes\Name;
use Laravel\Mcp\Server\Attributes\Title;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[IsReadOnly]
#[Name('get-card')]
#[Title('Get card')]
#[Description('Everything on one card: description, checklists (with item ids), comments, attachments and who created it.')]
class GetCardTool extends LanesTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate(['card_id' => ['required', 'integer']]);
        $card = $this->card($request, $data['card_id'])->loadDetails();

        return Response::json([
            ...$this->summary($card),
            'description' => $card->description,
            'created_by' => $card->creator?->name,
            'created_at' => $card->created_at?->toIso8601String(),
            'checklists' => $card->checklists->map(fn (Checklist $cl) => [
                'id' => $cl->id,
                'title' => $cl->title,
                'items' => $cl->items->map(fn (ChecklistItem $i) => ['id' => $i->id, 'text' => $i->body, 'done' => $i->is_done])->all(),
            ])->all(),
            'comments' => $card->comments->map(fn (Comment $c) => [
                'by' => $c->user?->name,
                'at' => $c->created_at?->toIso8601String(),
                'text' => $c->body,
            ])->all(),
            'attachments' => $card->attachments->pluck('name')->all(),
        ]);
    }

    public function schema(JsonSchema $schema): array
    {
        return ['card_id' => $schema->integer()->description('Card id.')->required()];
    }
}
