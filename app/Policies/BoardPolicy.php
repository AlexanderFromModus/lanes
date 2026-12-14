<?php

namespace App\Policies;

use App\Models\Board;
use App\Models\User;

/**
 * Members can see and edit everything on a board; only the owner can
 * delete it and manage who has access.
 */
class BoardPolicy
{
    public function view(User $user, Board $board): bool
    {
        return $board->hasMember($user);
    }

    public function update(User $user, Board $board): bool
    {
        return $board->hasMember($user);
    }

    public function delete(User $user, Board $board): bool
    {
        return $board->isOwnedBy($user);
    }

    public function manageMembers(User $user, Board $board): bool
    {
        return $board->isOwnedBy($user);
    }
}
