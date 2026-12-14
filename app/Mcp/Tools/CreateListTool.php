<?php

namespace App\Mcp\Tools;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Attributes\Name;
use Laravel\Mcp\Server\Attributes\Title;

#[Name('create-list')]
#[Title('Create list')]
#[Description('Add a list (column) at the right end of a board.')]
class CreateListTool extends LanesTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'board_id' => ['required', 'integer'],
            'name' => ['required', 'string', 'max:100'],
        ]);

        $board = $this->board($request, $data['board_id']);
        $list = $board->lists()->create([
            'name' => $data['name'],
            'position' => (int) $board->lists()->reorder()->max('position') + 1,
        ]);

        return Response::json(['created' => ['id' => $list->id, 'name' => $list->name, 'board' => $board->name]]);
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'board_id' => $schema->integer()->description('Board id.')->required(),
            'name' => $schema->string()->max(100)->description('List name.')->required(),
        ];
    }
}
