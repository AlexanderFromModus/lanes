<?php

namespace App\Http\Controllers;

use App\Models\Card;
use App\Models\Checklist;
use App\Models\ChecklistItem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ChecklistController extends Controller
{
    public function store(Request $request, Card $card): RedirectResponse
    {
        $this->authorizeBoard($card->board);

        $data = $request->validate(['title' => ['required', 'string', 'max:200']]);

        $card->checklists()->create([
            'title' => $data['title'],
            'position' => (int) $card->checklists()->reorder()->max('position') + 1,
        ]);

        return back();
    }

    public function update(Request $request, Checklist $checklist): RedirectResponse
    {
        $this->authorizeBoard($checklist->card->board);

        $checklist->update($request->validate(['title' => ['required', 'string', 'max:200']]));

        return back();
    }

    public function destroy(Checklist $checklist): RedirectResponse
    {
        $this->authorizeBoard($checklist->card->board);

        $checklist->delete();

        return back();
    }

    public function storeItem(Request $request, Checklist $checklist): RedirectResponse
    {
        $this->authorizeBoard($checklist->card->board);

        $data = $request->validate(['body' => ['required', 'string', 'max:500']]);

        $checklist->items()->create([
            'body' => $data['body'],
            'position' => (int) $checklist->items()->reorder()->max('position') + 1,
        ]);

        return back();
    }

    public function updateItem(Request $request, ChecklistItem $item): RedirectResponse
    {
        $this->authorizeBoard($item->checklist->card->board);

        $item->update($request->validate([
            'body' => ['sometimes', 'required', 'string', 'max:500'],
            'is_done' => ['sometimes', 'boolean'],
        ]));

        return back();
    }

    public function destroyItem(ChecklistItem $item): RedirectResponse
    {
        $this->authorizeBoard($item->checklist->card->board);

        $item->delete();

        return back();
    }
}
