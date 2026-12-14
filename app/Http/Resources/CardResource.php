<?php

namespace App\Http\Resources;

use App\Models\Attachment;
use App\Models\Card;
use App\Models\Checklist;
use App\Models\ChecklistItem;
use App\Models\Comment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * The full card, as shown in the card dialog and returned by the API.
 *
 * @mixin Card
 */
class CardResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'board_id' => $this->board_id,
            'list_id' => $this->board_list_id,
            'list_name' => $this->whenLoaded('list', fn () => $this->list->name),
            'title' => $this->title,
            'description' => $this->description,
            'position' => $this->position,
            'due_at' => $this->due_at?->toIso8601String(),
            'completed_at' => $this->completed_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'creator' => $this->whenLoaded('creator', fn () => $this->creator?->name),
            'labels' => LabelResource::collection($this->whenLoaded('labels')),
            'members' => MemberResource::collection($this->whenLoaded('members')),
            'checklists' => $this->whenLoaded('checklists', fn () => $this->checklists->map(fn (Checklist $checklist) => [
                'id' => $checklist->id,
                'title' => $checklist->title,
                'items' => $checklist->items->map(fn (ChecklistItem $item) => [
                    'id' => $item->id,
                    'body' => $item->body,
                    'is_done' => $item->is_done,
                ]),
            ])),
            'comments' => $this->whenLoaded('comments', fn () => $this->comments->map(fn (Comment $comment) => [
                'id' => $comment->id,
                'body' => $comment->body,
                'user' => $comment->user ? ['id' => $comment->user->id, 'name' => $comment->user->name, 'avatar' => $comment->user->avatar] : null,
                'created_at' => $comment->created_at?->toIso8601String(),
                'can_delete' => $request->user()?->id === $comment->user_id,
            ])),
            'attachments' => $this->whenLoaded('attachments', fn () => $this->attachments->map(fn (Attachment $attachment) => [
                'id' => $attachment->id,
                'name' => $attachment->name,
                'mime' => $attachment->mime,
                'size' => $attachment->size,
                'is_image' => $attachment->isImage(),
                'url' => route('attachments.show', $attachment),
                'user' => $attachment->user?->name,
                'created_at' => $attachment->created_at?->toIso8601String(),
            ])),
        ];
    }
}
