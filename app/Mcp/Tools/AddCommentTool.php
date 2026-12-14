<?php

namespace App\Mcp\Tools;

use App\Models\Comment;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Attributes\Name;
use Laravel\Mcp\Server\Attributes\Title;

#[Name('add-comment')]
#[Title('Add comment')]
#[Description('Add a comment to a card, as you.')]
class AddCommentTool extends LanesTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'card_id' => ['required', 'integer'],
            'text' => ['required', 'string', 'max:10000'],
        ]);

        $card = $this->card($request, $data['card_id']);
        $comment = new Comment(['body' => $data['text']]);
        $comment->card_id = $card->id;
        $comment->user_id = $this->user($request)->id;
        $comment->save();

        return Response::json(['commented_on' => $this->summary($card)]);
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'card_id' => $schema->integer()->description('Card id.')->required(),
            'text' => $schema->string()->max(10000)->description('Comment text.')->required(),
        ];
    }
}
