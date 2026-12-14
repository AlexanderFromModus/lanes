<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBoard;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Support\Facades\DB;

/**
 * @property int $id
 * @property int $board_id
 * @property int $board_list_id
 * @property int|null $created_by
 * @property string $title
 * @property string|null $description
 * @property int $position
 * @property CarbonImmutable|null $due_at
 * @property CarbonImmutable|null $completed_at
 * @property CarbonImmutable|null $archived_at
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable(['title', 'description', 'position', 'due_at', 'completed_at', 'archived_at'])]
class Card extends Model
{
    use BelongsToBoard;

    protected function casts(): array
    {
        return [
            'due_at' => 'datetime',
            'completed_at' => 'datetime',
            'archived_at' => 'datetime',
            'position' => 'integer',
        ];
    }

    public function boardId(): ?int
    {
        return $this->board_id;
    }

    protected static function booted(): void
    {
        // Database cascades remove the rows; this removes the files on disk.
        static::deleting(fn (self $card) => $card->attachments()->get()->each->delete());
    }

    /** @return BelongsTo<Board, $this> */
    public function board(): BelongsTo
    {
        return $this->belongsTo(Board::class);
    }

    /** @return BelongsTo<BoardList, $this> */
    public function list(): BelongsTo
    {
        return $this->belongsTo(BoardList::class, 'board_list_id');
    }

    /** @return BelongsTo<User, $this> */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /** @return BelongsToMany<Label, $this> */
    public function labels(): BelongsToMany
    {
        return $this->belongsToMany(Label::class)->orderBy('labels.id');
    }

    /** @return BelongsToMany<User, $this> */
    public function members(): BelongsToMany
    {
        return $this->belongsToMany(User::class)->orderBy('users.id');
    }

    /** @return HasMany<Checklist, $this> */
    public function checklists(): HasMany
    {
        return $this->hasMany(Checklist::class)->orderBy('position');
    }

    /** @return HasManyThrough<ChecklistItem, Checklist, $this> */
    public function checklistItems(): HasManyThrough
    {
        return $this->hasManyThrough(ChecklistItem::class, Checklist::class);
    }

    /** @return HasManyThrough<ChecklistItem, Checklist, $this> */
    public function checklistItemsDone(): HasManyThrough
    {
        return $this->checklistItems()->where('checklist_items.is_done', true);
    }

    /** @return HasMany<Comment, $this> */
    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class)->latest('id');
    }

    /** @return HasMany<Attachment, $this> */
    public function attachments(): HasMany
    {
        return $this->hasMany(Attachment::class)->latest('id');
    }

    /**
     * Everything the board view needs to draw a card's badges.
     *
     * @param  Builder<self>  $query
     */
    public function scopeWithSummary(Builder $query): void
    {
        $query->with(['labels', 'members'])
            ->withCount(['comments', 'attachments', 'checklistItems', 'checklistItemsDone']);
    }

    /**
     * Everything the card dialog shows.
     */
    public function loadDetails(): self
    {
        return $this->load([
            'list', 'creator', 'labels', 'members',
            'checklists.items', 'comments.user', 'attachments.user',
        ]);
    }

    /**
     * Add a new card at the bottom of a list.
     */
    public static function addTo(BoardList $list, string $title, ?User $creator = null): self
    {
        $card = new self([
            'title' => $title,
            'position' => (int) $list->cards()->reorder()->max('position') + 1,
        ]);
        $card->board_id = $list->board_id;
        $card->board_list_id = $list->id;
        $card->created_by = $creator?->id;
        $card->save();

        return $card;
    }

    /**
     * Move the card to a list (same board) at a zero-based index, then renumber
     * both affected lists so positions stay 0..n-1.
     */
    public function moveTo(BoardList $target, int $index): void
    {
        DB::transaction(function () use ($target, $index) {
            $sourceListId = $this->board_list_id;

            $ids = $target->cards()->whereKeyNot($this->id)->pluck('id')->all();
            $index = max(0, min($index, count($ids)));
            array_splice($ids, $index, 0, [$this->id]);

            $this->board_list_id = $target->id;
            $this->save();

            foreach ($ids as $position => $id) {
                self::whereKey($id)->update(['position' => $position, 'board_list_id' => $target->id]);
            }

            if ($sourceListId !== $target->id) {
                $sourceIds = self::where('board_list_id', $sourceListId)
                    ->whereNull('archived_at')->orderBy('position')->pluck('id');

                foreach ($sourceIds as $position => $id) {
                    self::whereKey($id)->update(['position' => $position]);
                }
            }
        });
    }
}
