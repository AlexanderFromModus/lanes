<?php

namespace App\Http\Controllers;

use App\Mail\BoardInvitationMail;
use App\Models\Board;
use App\Models\BoardInvitation;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Throwable;

class BoardMemberController extends Controller
{
    /**
     * Add an existing account to the board by email address.
     */
    public function store(Request $request, Board $board): RedirectResponse
    {
        $this->authorizeBoard($board, 'manageMembers');

        $data = $request->validate(['email' => ['required', 'email']]);

        $user = User::where('email', $data['email'])->first();

        if (! $user) {
            /** @var User $inviter */
            $inviter = $request->user();
            $invitation = BoardInvitation::issue($board, $data['email'], $inviter);

            try {
                Mail::to($invitation->email)->send(new BoardInvitationMail($invitation));
                $message = 'Invite sent to '.$invitation->email.'. You can also copy the link and share it yourself.';
            } catch (Throwable $e) {
                report($e);
                $message = 'The invite email could not be sent. Copy the link and share it yourself.';
            }

            Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

            return back();
        }

        if ($board->hasMember($user)) {
            throw ValidationException::withMessages(['email' => $user->name.' is already on this board.']);
        }

        $board->members()->attach($user->id, ['role' => 'member']);
        $board->touch();

        return back();
    }

    /**
     * Remove someone from the board. The owner can remove anyone but themselves;
     * members can remove themselves (leave the board).
     */
    public function destroy(Request $request, Board $board, User $user): RedirectResponse
    {
        /** @var User $actor */
        $actor = $request->user();

        if ($actor->id !== $user->id) {
            Gate::authorize('manageMembers', $board);
        } else {
            abort_unless($board->hasMember($actor), 404);
        }

        abort_if($board->isOwnedBy($user), 422, 'The owner cannot leave their own board.');

        $board->members()->detach($user->id);
        // Unassign them from this board's cards too.
        DB::table('card_user')
            ->where('user_id', $user->id)
            ->whereIn('card_id', $board->cards()->select('id'))
            ->delete();
        $board->touch();

        return $actor->id === $user->id ? to_route('dashboard') : back();
    }
}
