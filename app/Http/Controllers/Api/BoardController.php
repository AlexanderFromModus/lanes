<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\BoardListResource;
use App\Http\Resources\BoardResource;
use App\Models\Board;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class BoardController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        /** @var User $user */
        $user = $request->user();

        return BoardResource::collection(
            $user->boards()->whereNull('archived_at')->withCount('cards')->orderBy('name')->get()
        );
    }

    /**
     * The whole board: lists with their cards, labels and members.
     */
    public function show(Board $board): BoardResource
    {
        $this->authorizeBoard($board, 'view');

        return BoardResource::make($board->load([
            'lists.cards' => fn ($query) => $query->withSummary(),
            'labels',
            'members',
        ]));
    }

    public function storeList(Request $request, Board $board): BoardListResource
    {
        $this->authorizeBoard($board);

        $data = $request->validate(['name' => ['required', 'string', 'max:100']]);

        $list = $board->lists()->create([
            'name' => $data['name'],
            'position' => (int) $board->lists()->reorder()->max('position') + 1,
        ]);

        return BoardListResource::make($list);
    }
}
