<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBoard;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A column on a board. ("List" is a reserved word in PHP.)
 *
 * @property int $id
 * @property int $board_id
 * @property string $name
 * @property string|null $color
 * @property int $position
 * @property CarbonImmutable|null $archived_at
 */
#[Fillable(['name', 'color', 'position', 'archived_at'])]
class BoardList extends Model
{
    use BelongsToBoard;

    protected function casts(): array
    {
        return ['archived_at' => 'datetime', 'position' => 'integer'];
    }

    public function boardId(): ?int
    {
        return $this->board_id;
    }

    protected static function booted(): void
    {
        static::deleting(function (self $list) {
            Attachment::whereIn('card_id', Card::where('board_list_id', $list->id)->select('id'))->get()->each->delete();
        });
    }

    /** @return BelongsTo<Board, $this> */
    public function board(): BelongsTo
    {
        return $this->belongsTo(Board::class);
    }

    /** @return HasMany<Card, $this> */
    public function cards(): HasMany
    {
        return $this->hasMany(Card::class)->whereNull('archived_at')->orderBy('position');
    }
}
