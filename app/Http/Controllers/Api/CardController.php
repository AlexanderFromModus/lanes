<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CardResource;
use App\Http\Resources\CardSummaryResource;
use App\Models\BoardList;
use App\Models\Card;
use App\Models\Comment;
use App\Models\User;
use App\Support\Like;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class CardController extends Controller
{
    /**
     * Cards across all your boards. Filters: q (title/description), assigned=me,
     * due=overdue|soon (next 7 days), open=1 (not completed). Most urgent first.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        /** @var User $user */
        $user = $request->user();

        $data = $request->validate([
            'q' => ['nullable', 'string', 'max:200'],
            'assigned' => ['nullable', Rule::in(['me'])],
            'due' => ['nullable', Rule::in(['overdue', 'soon'])],
            'open' => ['nullable', 'boolean'],
            'board_id' => ['nullable', 'integer'],
        ]);

        $cards = Card::query()
            ->whereIn('board_id', $user->boards()->select('boards.id'))
            ->whereNull('archived_at')
            ->when($data['board_id'] ?? null, fn ($q, $boardId) => $q->where('board_id', $boardId))
            ->when($data['q'] ?? null, fn ($q, $term) => Like::anyColumn($q, ['title', 'description'], $term))
            ->when(($data['assigned'] ?? null) === 'me', fn ($q) => $q->whereHas('members', fn ($q) => $q->whereKey($user->id)))
            ->when(($data['due'] ?? null) === 'overdue', fn ($q) => $q->whereNull('completed_at')->where('due_at', '<', now()))
            ->when(($data['due'] ?? null) === 'soon', fn ($q) => $q->whereNull('completed_at')->whereBetween('due_at', [now(), now()->addDays(7)]))
            ->when($request->boolean('open'), fn ($q) => $q->whereNull('completed_at'))
            ->withSummary()
            ->orderByRaw('due_at is null, due_at')
            ->latest('updated_at')
            ->limit(100)
            ->get();

        return CardSummaryResource::collection($cards);
    }

    public function store(Request $request, BoardList $list): CardResource
    {
        $this->authorizeBoard($list->board);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:500'],
            'description' => ['nullable', 'string', 'max:20000'],
            'due_at' => ['nullable', 'date'],
            'label_ids' => ['nullable', 'array'],
            'label_ids.*' => ['integer'],
        ]);

        /** @var User $user */
        $user = $request->user();
        $card = Card::addTo($list, $data['title'], $user);
        $card->fill(collect($data)->only(['description', 'due_at'])->all())->save();

        if (! empty($data['label_ids'])) {
            $card->labels()->sync($list->board->labels()->whereKey($data['label_ids'])->pluck('id'));
        }

        return CardResource::make($card->loadDetails());
    }

    public function show(Card $card): CardResource
    {
        $this->authorizeBoard($card->board, 'view');

        return CardResource::make($card->loadDetails());
    }

    /**
     * Change any of: title, description, due_at, completed, label_ids, member_ids,
     * and move with list_id (+ optional index, default: bottom).
     */
    public function update(Request $request, Card $card): CardResource
    {
        $this->authorizeBoard($card->board);

        $data = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:500'],
            'description' => ['sometimes', 'nullable', 'string', 'max:20000'],
            'due_at' => ['sometimes', 'nullable', 'date'],
            'completed' => ['sometimes', 'boolean'],
            'label_ids' => ['sometimes', 'array'],
            'label_ids.*' => ['integer'],
            'member_ids' => ['sometimes', 'array'],
            'member_ids.*' => ['integer'],
            'list_id' => ['sometimes', 'integer'],
            'index' => ['sometimes', 'integer', 'min:0'],
        ]);

        if (array_key_exists('completed', $data)) {
            $card->completed_at = $data['completed'] ? now() : null;
        }

        $card->fill(collect($data)->only(['title', 'description', 'due_at'])->all())->save();

        if (array_key_exists('label_ids', $data)) {
            $card->labels()->sync($card->board->labels()->whereKey($data['label_ids'])->pluck('id'));
        }

        if (array_key_exists('member_ids', $data)) {
            $card->members()->sync($card->board->members()->whereKey($data['member_ids'])->pluck('users.id'));
        }

        if (array_key_exists('list_id', $data)) {
            $list = BoardList::where('board_id', $card->board_id)->whereKey($data['list_id'])->firstOrFail();
            $card->moveTo($list, $data['index'] ?? PHP_INT_MAX);
        }

        $card->touch();

        return CardResource::make($card->refresh()->loadDetails());
    }

    public function destroy(Card $card): Response
    {
        $this->authorizeBoard($card->board);

        $card->delete();

        return response()->noContent();
    }

    public function comment(Request $request, Card $card): CardResource
    {
        $this->authorizeBoard($card->board);

        $data = $request->validate(['body' => ['required', 'string', 'max:10000']]);

        $comment = new Comment($data);
        $comment->card_id = $card->id;
        $comment->user_id = $request->user()?->id;
        $comment->save();

        return CardResource::make($card->loadDetails());
    }
}
