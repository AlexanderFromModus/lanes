<?php

namespace App\Http\Controllers;

use App\Models\Card;
use App\Models\User;
use Illuminate\Http\RedirectResponse;

class CardMemberController extends Controller
{
    /**
     * Assign a board member to a card, or unassign them.
     */
    public function toggle(Card $card, User $user): RedirectResponse
    {
        $this->authorizeBoard($card->board);
        abort_unless($card->board->hasMember($user), 404);

        $card->members()->toggle($user->id);
        $card->touch();

        return back();
    }
}
