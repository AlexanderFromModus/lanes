<?php

namespace App\Models\Concerns;

use App\Support\BoardChanges;

/**
 * Marks the owning board as changed whenever the model is saved or deleted,
 * which triggers a live update for everyone else looking at that board.
 */
trait BelongsToBoard
{
    abstract public function boardId(): ?int;

    public static function bootBelongsToBoard(): void
    {
        static::saved(fn (self $model) => app(BoardChanges::class)->touch($model->boardId()));
        static::deleted(fn (self $model) => app(BoardChanges::class)->touch($model->boardId()));
    }
}
