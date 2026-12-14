<?php

namespace App\Http\Controllers;

use App\Http\Resources\BoardResource;
use App\Http\Resources\CardResource;
use App\Models\Board;
use App\Models\BoardInvitation;
use App\Models\Card;
use App\Models\Label;
use App\Models\User;
use App\Support\Like;
use App\Support\UploadLimit;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class BoardController extends Controller
{
    public function index(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();

        $boards = $user->boards()
            ->whereNull('archived_at')
            ->with(['lists' => fn ($query) => $query->withCount(['cards' => fn ($q) => $q->whereNull('completed_at')])])
            ->withCount(['cards' => fn ($q) => $q->whereNull('archived_at')->whereNull('completed_at')])
            ->orderByDesc('updated_at')
            ->get();

        $boardIds = $boards->pluck('id');
        $cards = fn () => Card::query()->whereIn('board_id', $boardIds)->whereNull('archived_at');
        $search = trim((string) $request->query('q', ''));

        return Inertia::render('dashboard', [
            'boards' => $boards->map(fn (Board $board) => [
                'id' => $board->id,
                'name' => $board->name,
                'color' => $board->color,
                'open_cards' => $board->cards_count,
                'updated_at' => $board->updated_at?->toIso8601String(),
                'lists' => $board->lists->map(fn ($list) => [
                    'name' => $list->name,
                    'open_cards' => $list->cards_count,
                ]),
            ]),
            'stats' => [
                'assigned' => $cards()->whereNull('completed_at')->whereHas('members', fn ($q) => $q->whereKey($user->id))->count(),
                'overdue' => $cards()->whereNull('completed_at')->where('due_at', '<', now())->count(),
                'due_this_week' => $cards()->whereNull('completed_at')->whereBetween('due_at', [now(), now()->addDays(7)])->count(),
                'done_this_week' => $cards()->where('completed_at', '>=', now()->subDays(7))->count(),
            ],
            'upcoming' => $this->cardRows(
                $cards()->whereNull('completed_at')->whereNotNull('due_at')
                    ->where('due_at', '<=', now()->addDays(14))
                    ->orderBy('due_at')->limit(6)->get()
            ),
            'search' => $search,
            'results' => $search === '' ? null : $this->cardRows(
                Like::anyColumn($cards(), ['title', 'description'], $search)
                    ->latest('updated_at')->limit(20)->get()
            ),
            'colors' => Board::COLORS,
        ]);
    }

    /**
     * Compact rows for the overview: a card plus where it lives.
     *
     * @param  EloquentCollection<int, Card>  $cards
     * @return array<int, array<string, mixed>>
     */
    private function cardRows(EloquentCollection $cards): array
    {
        $cards->load(['board:id,name,color', 'list:id,name']);

        return $cards->map(fn (Card $card) => [
            'id' => $card->id,
            'title' => $card->title,
            'due_at' => $card->due_at?->toIso8601String(),
            'completed_at' => $card->completed_at?->toIso8601String(),
            'list' => $card->list->name,
            'board' => ['id' => $card->board->id, 'name' => $card->board->name, 'color' => $card->board->color],
        ])->values()->all();
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'color' => ['nullable', Rule::in(Board::COLORS)],
        ]);

        /** @var User $user */
        $user = $request->user();
        $board = Board::createFor($user, $data['name'], $data['color'] ?? 'slate');

        return to_route('boards.show', $board);
    }

    /**
     * The board page. With a card in the URL the card dialog opens on top,
     * so card links can be shared and survive a refresh.
     */
    public function show(Board $board, ?Card $card = null): Response
    {
        $this->authorizeBoard($board, 'view');

        $board->load([
            'lists.cards' => fn ($query) => $query->withSummary(),
            'labels',
            'members',
        ]);

        return Inertia::render('boards/show', [
            'board' => BoardResource::make($board),
            'card' => fn () => $card ? CardResource::make($card->loadDetails()) : null,
            'colors' => Board::COLORS,
            'labelColors' => Label::COLORS,
            'maxUploadBytes' => UploadLimit::bytes(),
            'invitations' => fn () => $board->isOwnedBy(request()->user())
                ? $board->invitations()->valid()->latest()->get()->map(fn (BoardInvitation $i) => [
                    'id' => $i->id,
                    'email' => $i->email,
                    'url' => $i->url(),
                    'expires_at' => $i->expires_at->toIso8601String(),
                ])
                : [],
        ]);
    }

    public function update(Request $request, Board $board): RedirectResponse
    {
        $this->authorizeBoard($board);

        $board->update($request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:100'],
            'color' => ['sometimes', Rule::in(Board::COLORS)],
        ]));

        return back();
    }

    public function destroy(Board $board): RedirectResponse
    {
        $this->authorizeBoard($board, 'delete');

        $board->delete();

        return to_route('dashboard');
    }
}
