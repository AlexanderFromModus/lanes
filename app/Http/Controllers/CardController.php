<?php

namespace App\Http\Controllers;

use App\Models\BoardList;
use App\Models\Card;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class CardController extends Controller
{
    public function store(Request $request, BoardList $list): RedirectResponse
    {
        $this->authorizeBoard($list->board);

        $data = $request->validate(['title' => ['required', 'string', 'max:500']]);

        /** @var User $user */
        $user = $request->user();
        Card::addTo($list, $data['title'], $user);

        return back();
    }

    public function update(Request $request, Card $card): RedirectResponse
    {
        $this->authorizeBoard($card->board);

        $data = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:500'],
            'description' => ['sometimes', 'nullable', 'string', 'max:20000'],
            'due_at' => ['sometimes', 'nullable', 'date'],
            'completed' => ['sometimes', 'boolean'],
        ]);

        if (array_key_exists('completed', $data)) {
            $card->completed_at = $data['completed'] ? now() : null;
            unset($data['completed']);
        }

        $card->fill($data)->save();

        return back();
    }

    public function destroy(Card $card): RedirectResponse
    {
        $board = $card->board;
        $this->authorizeBoard($board);

        $card->delete();

        return to_route('boards.show', $board);
    }

    /**
     * Drag and drop: put the card in a list (same board) at a zero-based index.
     */
    public function move(Request $request, Card $card): RedirectResponse
    {
        $this->authorizeBoard($card->board);

        $data = $request->validate([
            'list_id' => ['required', 'integer'],
            'index' => ['required', 'integer', 'min:0'],
        ]);

        $list = BoardList::where('board_id', $card->board_id)->whereKey($data['list_id'])->firstOrFail();
        $card->moveTo($list, $data['index']);

        return back();
    }
}
