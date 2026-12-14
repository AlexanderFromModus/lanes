<?php

namespace App\Http\Controllers;

use App\Models\Board;
use App\Models\BoardList;
use App\Models\Label;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class BoardListController extends Controller
{
    public function store(Request $request, Board $board): RedirectResponse
    {
        $this->authorizeBoard($board);

        $data = $request->validate(['name' => ['required', 'string', 'max:100']]);

        $board->lists()->create([
            'name' => $data['name'],
            'position' => (int) $board->lists()->reorder()->max('position') + 1,
        ]);

        return back();
    }

    public function update(Request $request, BoardList $list): RedirectResponse
    {
        $this->authorizeBoard($list->board);

        $list->update($request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:100'],
            'color' => ['sometimes', 'nullable', Rule::in(Label::COLORS)],
        ]));

        return back();
    }

    public function destroy(BoardList $list): RedirectResponse
    {
        $this->authorizeBoard($list->board);

        $list->delete();

        return back();
    }

    /**
     * Save a new column order: the full list of ids, left to right.
     */
    public function reorder(Request $request, Board $board): RedirectResponse
    {
        $this->authorizeBoard($board);

        $data = $request->validate([
            'ids' => ['required', 'array', 'max:500'],
            'ids.*' => ['integer', 'distinct'],
        ]);

        $current = $board->lists()->pluck('id')->sort()->values()->all();
        $given = $request->collect('ids')->map(fn ($id) => (int) $id)->sort()->values()->all();
        abort_unless($current === $given, 422, 'The list order is out of date. Reload the board.');

        DB::transaction(function () use ($board, $data) {
            foreach (array_values($data['ids']) as $position => $id) {
                $board->lists()->whereKey($id)->update(['position' => $position]);
            }
        });

        $board->touch();

        return back();
    }
}
