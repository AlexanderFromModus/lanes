<?php

namespace App\Http\Controllers;

use App\Models\Card;
use App\Models\Comment;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class CommentController extends Controller
{
    public function store(Request $request, Card $card): RedirectResponse
    {
        $this->authorizeBoard($card->board);

        $data = $request->validate(['body' => ['required', 'string', 'max:10000']]);

        $comment = new Comment($data);
        $comment->card_id = $card->id;
        $comment->user_id = $request->user()?->id;
        $comment->save();

        return back();
    }

    /**
     * Only the author can delete a comment.
     */
    public function destroy(Request $request, Comment $comment): RedirectResponse
    {
        abort_unless($comment->user_id === $request->user()?->id, 403);
        $this->authorizeBoard($comment->card->board, 'view');

        $comment->delete();

        return back();
    }
}
