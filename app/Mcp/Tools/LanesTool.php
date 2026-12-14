<?php

namespace App\Mcp\Tools;

use App\Models\Board;
use App\Models\BoardList;
use App\Models\Card;
use App\Models\Label;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;
use Laravel\Mcp\Request;
use Laravel\Mcp\Server\Tool;
use RuntimeException;

/**
 * Shared helpers: every tool acts as the token's user and only sees boards
 * that user is a member of, exactly like the web app.
 */
abstract class LanesTool extends Tool
{
    protected function user(Request $request): User
    {
        $user = $request->user();

        if (! $user instanceof User) {
            throw new RuntimeException('Not authenticated.');
        }

        return $user;
    }

    protected function board(Request $request, int $id): Board
    {
        $board = Board::find($id);

        if (! $board || ! $board->hasMember($this->user($request))) {
            throw new RuntimeException("No board with id {$id} that you have access to.");
        }

        return $board;
    }

    protected function card(Request $request, int $id): Card
    {
        $card = Card::with('board')->find($id);

        if (! $card || ! $card->board->hasMember($this->user($request))) {
            throw new RuntimeException("No card with id {$id} that you have access to.");
        }

        return $card;
    }

    /**
     * A list on the board by id or by (case-insensitive) name.
     */
    protected function list(Board $board, int|string $list): BoardList
    {
        $found = is_numeric($list)
            ? $board->lists()->whereKey((int) $list)->first()
            : $board->lists()->get()->first(fn (BoardList $l) => Str::lower($l->name) === Str::lower(trim($list)));

        if (! $found) {
            $names = $board->lists()->pluck('name')->implode(', ');

            throw new RuntimeException("No list \"{$list}\" on {$board->name}. Lists: {$names}.");
        }

        return $found;
    }

    /**
     * Labels on the board by name (or colour for unnamed labels), case-insensitive.
     *
     * @param  list<string>  $names
     * @return Collection<int, Label>
     */
    protected function labels(Board $board, array $names): Collection
    {
        $all = $board->labels()->get();

        return collect($names)->map(function (string $name) use ($all, $board) {
            $needle = Str::lower(trim($name));
            $label = $all->first(fn (Label $l) => Str::lower((string) $l->name) === $needle)
                ?? $all->first(fn (Label $l) => $l->name === null && $l->color === $needle);

            if (! $label) {
                $known = $all->map(fn (Label $l) => $l->name ?? $l->color)->implode(', ');

                throw new RuntimeException("No label \"{$name}\" on {$board->name}. Labels: {$known}.");
            }

            return $label;
        });
    }

    /**
     * Board members by name or email; "me" is the token's user.
     *
     * @param  list<string>  $people
     * @return Collection<int, User>
     */
    protected function members(Request $request, Board $board, array $people): Collection
    {
        $all = $board->members()->get();
        $me = $this->user($request);

        return collect($people)->map(function (string $who) use ($all, $me, $board) {
            $needle = Str::lower(trim($who));

            if ($needle === 'me') {
                return $me;
            }

            $user = $all->first(fn (User $u) => Str::lower($u->email) === $needle)
                ?? $all->first(fn (User $u) => Str::lower($u->name) === $needle)
                ?? $all->first(fn (User $u) => Str::startsWith(Str::lower($u->name), $needle));

            if (! $user) {
                throw new RuntimeException("\"{$who}\" is not a member of {$board->name}. Members: ".$all->pluck('name')->implode(', ').'.');
            }

            return $user;
        });
    }

    /**
     * How a card is described to the model: compact, with names instead of ids.
     *
     * @return array<string, mixed>
     */
    protected function summary(Card $card): array
    {
        $card->loadMissing(['board', 'list', 'labels', 'members']);
        $card->loadCount(['checklistItems', 'checklistItemsDone', 'comments']);

        return array_filter([
            'id' => $card->id,
            'title' => $card->title,
            'board' => ['id' => $card->board->id, 'name' => $card->board->name],
            'list' => ['id' => $card->list->id, 'name' => $card->list->name],
            'due_at' => $card->due_at?->toIso8601String(),
            'overdue' => $card->due_at && ! $card->completed_at && $card->due_at->isPast() ? true : null,
            'completed' => $card->completed_at !== null,
            'labels' => $card->labels->map(fn (Label $l) => $l->name ?? $l->color)->values()->all() ?: null,
            'members' => $card->members->pluck('name')->all() ?: null,
            'checklist' => $card->checklist_items_count ? "{$card->checklist_items_done_count}/{$card->checklist_items_count}" : null,
            'comments' => $card->comments_count ?: null,
            'url' => route('boards.cards.show', [$card->board_id, $card->id]),
        ], fn ($v) => $v !== null);
    }
}
