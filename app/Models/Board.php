<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBoard;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

/**
 * @property int $id
 * @property int $user_id
 * @property string $name
 * @property string $color
 * @property CarbonImmutable|null $archived_at
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable(['name', 'color', 'archived_at'])]
class Board extends Model
{
    use BelongsToBoard;

    public const COLORS = ['slate', 'blue', 'green', 'orange', 'red', 'purple', 'pink', 'teal'];

    protected function casts(): array
    {
        return ['archived_at' => 'datetime'];
    }

    public function boardId(): ?int
    {
        return $this->id;
    }

    protected static function booted(): void
    {
        static::deleting(fn (self $board) => Storage::disk('local')->deleteDirectory('attachments/'.$board->id));
    }

    /** @return BelongsTo<User, $this> */
    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /** @return BelongsToMany<User, $this> */
    public function members(): BelongsToMany
    {
        return $this->belongsToMany(User::class)->withPivot('role')->withTimestamps()->orderBy('board_user.created_at')->orderBy('users.id');
    }

    /** @return HasMany<BoardList, $this> */
    public function lists(): HasMany
    {
        return $this->hasMany(BoardList::class)->whereNull('archived_at')->orderBy('position');
    }

    /** @return HasMany<Card, $this> */
    public function cards(): HasMany
    {
        return $this->hasMany(Card::class);
    }

    /** @return HasMany<BoardInvitation, $this> */
    public function invitations(): HasMany
    {
        return $this->hasMany(BoardInvitation::class);
    }

    /** @return HasMany<Label, $this> */
    public function labels(): HasMany
    {
        return $this->hasMany(Label::class)->orderBy('id');
    }

    public function hasMember(User $user): bool
    {
        return $this->members()->whereKey($user->id)->exists();
    }

    public function isOwnedBy(User $user): bool
    {
        return $this->user_id === $user->id;
    }

    /**
     * Create a board owned by the user, with the owner as first member
     * and a sensible set of starting lists and labels.
     */
    public static function createFor(User $user, string $name, string $color = 'slate'): self
    {
        $board = new self(['name' => $name, 'color' => $color]);
        $board->user_id = $user->id;
        $board->save();

        $board->members()->attach($user->id, ['role' => 'owner']);

        foreach (['To do', 'Doing', 'Done'] as $position => $listName) {
            $board->lists()->create(['name' => $listName, 'position' => $position]);
        }

        foreach (['green', 'yellow', 'orange', 'red', 'purple', 'blue'] as $labelColor) {
            $board->labels()->create(['color' => $labelColor]);
        }

        return $board;
    }
}
