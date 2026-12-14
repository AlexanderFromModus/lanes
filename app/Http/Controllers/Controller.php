<?php

namespace App\Http\Controllers;

use App\Models\Board;
use Illuminate\Support\Facades\Gate;

abstract class Controller
{
    /**
     * Every write below a board (lists, cards, labels, ...) only needs board membership.
     */
    protected function authorizeBoard(Board $board, string $ability = 'update'): void
    {
        Gate::authorize($ability, $board);
    }
}
