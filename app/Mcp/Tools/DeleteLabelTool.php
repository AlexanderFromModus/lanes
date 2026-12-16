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
#[Name('delete-label')]
#[Title('Delete label')]
#[Description('Delete a label from a board; it comes off every card that has it. Only delete when the user asks for it.')]
class DeleteLabelTool extends LanesTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'board_id' => ['required', 'integer'],
            'label' => ['required', 'string'],
        ]);

        $board = $this->board($request, $data['board_id']);
        $label = $this->labels($board, [$data['label']])->first();
        $cards = $label->cards()->count();
        $label->delete();

        return Response::json(['deleted' => array_filter([
            'name' => $label->name,
            'color' => $label->color,
            'board' => $board->name,
            'removed_from_cards' => $cards,
        ], fn ($v) => $v !== null)]);
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'board_id' => $schema->integer()->description('Board id.')->required(),
            'label' => $schema->string()->description('The label: its name, or its colour if it has no name.')->required(),
        ];
    }
}
