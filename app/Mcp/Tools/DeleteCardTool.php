<?php

namespace App\Mcp\Tools;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Attributes\Name;
use Laravel\Mcp\Server\Attributes\Title;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;

#[IsDestructive]
#[Name('delete-card')]
#[Title('Delete card')]
#[Description('Delete a card for good, with its checklists, comments and files. Prefer completing a card; only delete when the user asks for it.')]
class DeleteCardTool extends LanesTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate(['card_id' => ['required', 'integer']]);
        $card = $this->card($request, $data['card_id']);
        $summary = $this->summary($card);
        $card->delete();

        return Response::json(['deleted' => ['id' => $summary['id'], 'title' => $summary['title'], 'board' => $summary['board']['name']]]);
    }

    public function schema(JsonSchema $schema): array
    {
        return ['card_id' => $schema->integer()->description('Card id.')->required()];
    }
}
