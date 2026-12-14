<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBoard;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

/**
 * Files live on the private "local" disk and are only served through
 * an authorized download route.
 *
 * @property int $id
 * @property int $card_id
 * @property int|null $user_id
 * @property string $path
 * @property string $name
 * @property string|null $mime
 * @property int $size
 * @property CarbonImmutable|null $created_at
 * @property-read Card $card
 */
#[Fillable(['path', 'name', 'mime', 'size'])]
class Attachment extends Model
{
    use BelongsToBoard;

    protected static function booted(): void
    {
        static::deleted(fn (self $attachment) => Storage::disk('local')->delete($attachment->path));
    }

    public function boardId(): ?int
    {
        return $this->card->board_id;
    }

    /** @return BelongsTo<Card, $this> */
    public function card(): BelongsTo
    {
        return $this->belongsTo(Card::class);
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** Image types that are safe to show inline. SVG is not: it can carry scripts. */
    public const INLINE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif'];

    public function isImage(): bool
    {
        return in_array($this->mime, self::INLINE_TYPES, true);
    }
}
