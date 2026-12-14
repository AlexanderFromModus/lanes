<?php

namespace App\Http\Resources;

use App\Models\Card;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * What a card looks like on the board: enough for the badges, not the full detail.
 *
 * @mixin Card
 */
class CardSummaryResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'list_id' => $this->board_list_id,
            'title' => $this->title,
            'position' => $this->position,
            'due_at' => $this->due_at?->toIso8601String(),
            'completed_at' => $this->completed_at?->toIso8601String(),
            'has_description' => filled($this->description),
            'label_ids' => $this->whenLoaded('labels', fn () => $this->labels->pluck('id')),
            'member_ids' => $this->whenLoaded('members', fn () => $this->members->pluck('id')),
            'comments_count' => $this->whenCounted('comments'),
            'attachments_count' => $this->whenCounted('attachments'),
            'checklist_items_count' => $this->whenCounted('checklistItems'),
            'checklist_items_done_count' => $this->whenCounted('checklistItemsDone'),
        ];
    }
}
