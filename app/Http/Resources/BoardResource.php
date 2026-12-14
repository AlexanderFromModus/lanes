<?php

namespace App\Http\Resources;

use App\Models\Board;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Board */
class BoardResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'color' => $this->color,
            'owner_id' => $this->user_id,
            'is_owner' => $request->user()?->id === $this->user_id,
            'lists' => BoardListResource::collection($this->whenLoaded('lists')),
            'labels' => LabelResource::collection($this->whenLoaded('labels')),
            'members' => MemberResource::collection($this->whenLoaded('members')),
            'cards_count' => $this->whenCounted('cards'),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
