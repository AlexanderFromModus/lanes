<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

/**
 * An invite to a board for someone who has no account yet. Whoever opens
 * the link (and signs up or logs in) joins the board; the link is the key.
 *
 * @property int $id
 * @property int $board_id
 * @property int|null $invited_by
 * @property string $email
 * @property string $token
 * @property CarbonImmutable $expires_at
 * @property-read Board $board
 * @property-read User $inviter
 */
#[Fillable(['email'])]
class BoardInvitation extends Model
{
    public const DAYS_VALID = 14;

    protected function casts(): array
    {
        return ['expires_at' => 'datetime'];
    }

    /** @return BelongsTo<Board, $this> */
    public function board(): BelongsTo
    {
        return $this->belongsTo(Board::class);
    }

    /** @return BelongsTo<User, $this> */
    public function inviter(): BelongsTo
    {
        // The inviter's account may since have been deleted.
        return $this->belongsTo(User::class, 'invited_by')->withDefault(['name' => 'Someone']);
    }

    /**
     * Create (or renew) the invite for this email on this board.
     */
    public static function issue(Board $board, string $email, User $inviter): self
    {
        $invitation = self::firstOrNew(['board_id' => $board->id, 'email' => Str::lower($email)]);
        $invitation->board_id = $board->id;
        $invitation->invited_by = $inviter->id;
        $invitation->token = Str::random(48);
        $invitation->expires_at = now()->addDays(self::DAYS_VALID);
        $invitation->save();

        return $invitation;
    }

    /**
     * @param  Builder<self>  $query
     */
    public function scopeValid(Builder $query): void
    {
        $query->where('expires_at', '>', now());
    }

    public function url(): string
    {
        return route('invitations.show', $this->token);
    }

    /**
     * Put the user on the board and use up the invite.
     */
    public function acceptFor(User $user): Board
    {
        $board = $this->board;

        if (! $board->hasMember($user)) {
            $board->members()->attach($user->id, ['role' => 'member']);
            $board->touch();
        }

        $this->delete();

        return $board;
    }
}
