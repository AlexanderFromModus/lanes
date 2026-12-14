<?php

namespace App\Http\Controllers;

use App\Models\Board;
use App\Models\BoardInvitation;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class InvitationController extends Controller
{
    /** Session key for an invite opened by someone who still has to log in or sign up. */
    public const SESSION_KEY = 'invitation_token';

    /**
     * Someone opened an invite link.
     */
    public function show(Request $request, string $token): RedirectResponse|Response
    {
        $invitation = BoardInvitation::with('board')->valid()->where('token', $token)->first();

        if (! $invitation) {
            return Inertia::render('auth/invitation-invalid');
        }

        /** @var User|null $user */
        $user = $request->user();

        if ($user) {
            $board = $invitation->acceptFor($user);
            Inertia::flash('toast', ['type' => 'success', 'message' => 'You joined '.$board->name.'.']);

            return to_route('boards.show', $board);
        }

        // Remember the invite through login or sign-up; the Login/Registered listener accepts it.
        $request->session()->put(self::SESSION_KEY, $invitation->token);

        return User::where('email', $invitation->email)->exists()
            ? to_route('login')
            : to_route('register');
    }

    /**
     * The owner takes an invite back.
     */
    public function destroy(BoardInvitation $invitation): RedirectResponse
    {
        $this->authorizeBoard($invitation->board, 'manageMembers');

        $invitation->delete();

        return back();
    }

    /**
     * The invite remembered in this session, if it is still valid.
     */
    public static function pending(Request $request): ?BoardInvitation
    {
        $token = $request->session()->get(self::SESSION_KEY);

        return $token ? BoardInvitation::with(['board', 'inviter'])->valid()->where('token', $token)->first() : null;
    }

    /**
     * Accept the remembered invite for a user who just logged in or signed up.
     */
    public static function acceptPending(Request $request, User $user): ?Board
    {
        $invitation = self::pending($request);
        $request->session()->forget(self::SESSION_KEY);

        // An invite to this exact address proves the address works: skip the verify step.
        if ($invitation && strtolower($user->email) === $invitation->email && ! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
        }

        // Invites sent to this email address are accepted too, link or not.
        BoardInvitation::with('board')->valid()->where('email', strtolower($user->email))
            ->when($invitation, fn ($q) => $q->whereKeyNot($invitation->id))
            ->get()->each->acceptFor($user);

        return $invitation?->acceptFor($user);
    }
}
