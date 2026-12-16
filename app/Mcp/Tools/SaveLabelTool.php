<?php

namespace App\Mcp\Tools;

use App\Models\Label;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Attributes\Name;
use Laravel\Mcp\Server\Attributes\Title;
use Laravel\Mcp\Server\Tools\Annotations\IsIdempotent;
use RuntimeException;

#[IsIdempotent]
#[Name('save-label')]
#[Title('Create or change label')]
#[Description('Create a label on a board, or rename or recolour one. Pass "label" (its current name, or its colour if it has no name) to change it; leave "label" out to create a new one, which needs a colour. A null name makes a label colour-only.')]
class SaveLabelTool extends LanesTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'board_id' => ['required', 'integer'],
            'label' => ['sometimes', 'string'],
            'name' => ['sometimes', 'nullable', 'string', 'max:50'],
            'color' => ['sometimes', Rule::in(Label::COLORS)],
        ]);

        $board = $this->board($request, $data['board_id']);
        $label = isset($data['label']) ? $this->labels($board, [$data['label']])->first() : null;

        if (! $label && ! isset($data['color'])) {
            throw new RuntimeException('A new label needs a colour: '.implode(', ', Label::COLORS).'.');
        }

        if (array_key_exists('name', $data)) {
            $data['name'] = filled($data['name']) ? trim($data['name']) : null;
        }

        // Tools find labels by name, so two labels with one name would make one unreachable.
        if (filled($data['name'] ?? null)) {
            $clash = $board->labels()->get()->first(fn (Label $l) => $l->id !== $label?->id
                && Str::lower((string) $l->name) === Str::lower($data['name']));

            if ($clash) {
                throw new RuntimeException("{$board->name} already has a label called \"{$clash->name}\" ({$clash->color}).");
            }
        }

        $attributes = collect($data)->only(['name', 'color'])->all();
        $created = ! $label;
        $label = $label
            ? tap($label)->update($attributes)
            : $board->labels()->create($attributes);

        return Response::json([
            $created ? 'created' : 'updated' => array_filter([
                'name' => $label->name,
                'color' => $label->color,
                'board' => $board->name,
            ], fn ($v) => $v !== null),
        ]);
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'board_id' => $schema->integer()->description('Board id.')->required(),
            'label' => $schema->string()->description('The label to change: its current name, or its colour if it has no name. Leave out to create a label.'),
            'name' => $schema->string()->max(50)->nullable()->description('New name; null removes the name.'),
            'color' => $schema->string()->enum(Label::COLORS)->description('Label colour. Required when creating.'),
        ];
    }
}
