<?php

namespace App\Http\Controllers;

use App\Models\Board;
use App\Models\Card;
use App\Models\Label;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LabelController extends Controller
{
    public function store(Request $request, Board $board): RedirectResponse
    {
        $this->authorizeBoard($board);

        $board->labels()->create($request->validate([
            'name' => ['nullable', 'string', 'max:50'],
            'color' => ['required', Rule::in(Label::COLORS)],
        ]));

        return back();
    }

    public function update(Request $request, Label $label): RedirectResponse
    {
        $this->authorizeBoard($label->board);

        $label->update($request->validate([
            'name' => ['nullable', 'string', 'max:50'],
            'color' => ['sometimes', Rule::in(Label::COLORS)],
        ]));

        return back();
    }

    public function destroy(Label $label): RedirectResponse
    {
        $this->authorizeBoard($label->board);

        $label->delete();

        return back();
    }

    /**
     * Put a label on a card, or take it off.
     */
    public function toggle(Card $card, Label $label): RedirectResponse
    {
        $this->authorizeBoard($card->board);
        abort_unless($label->board_id === $card->board_id, 404);

        $card->labels()->toggle($label->id);
        $card->touch();

        return back();
    }
}
