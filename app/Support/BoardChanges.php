<?php

namespace App\Support;

use App\Events\BoardChanged;
use Throwable;

/**
 * Collects the boards touched during a request and broadcasts one
 * "board changed" event per board once the response has been sent,
 * so a reorder that updates twenty rows still sends a single event.
 */
class BoardChanges
{
    /** @var array<int, true> */
    private array $boardIds = [];

    public function touch(?int $boardId): void
    {
        if ($boardId !== null) {
            $this->boardIds[$boardId] = true;
        }
    }

    public function flush(): void
    {
        $boardIds = array_keys($this->boardIds);
        $this->boardIds = [];

        foreach ($boardIds as $boardId) {
            try {
                broadcast(new BoardChanged($boardId))->toOthers();
            } catch (Throwable $e) {
                // Live updates are best effort; a down websocket server must not break writes.
                report($e);
            }
        }
    }
}
