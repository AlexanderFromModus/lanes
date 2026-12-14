<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBoard;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $checklist_id
 * @property string $body
 * @property bool $is_done
 * @property int $position
 * @property-read Checklist $checklist
 */
#[Fillable(['body', 'is_done', 'position'])]
class ChecklistItem extends Model
{
    use BelongsToBoard;

    protected function casts(): array
    {
        return ['is_done' => 'boolean'];
    }

    public function boardId(): ?int
    {
        return $this->checklist->card->board_id;
    }

    /** @return BelongsTo<Checklist, $this> */
    public function checklist(): BelongsTo
    {
        return $this->belongsTo(Checklist::class);
    }
}
