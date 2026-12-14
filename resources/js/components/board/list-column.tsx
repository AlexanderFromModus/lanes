import {
    SortableContext,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { MoreHorizontal, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CardTile } from '@/components/board/card-tile';
import { stableKey, useListMotion } from '@/components/motion';
import { confirmAction } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { accentHex } from '@/lib/board';
import { mutate, nextTempId } from '@/lib/optimistic';
import { cn } from '@/lib/utils';
import type { BoardList, Label, Member } from '@/types';

type Props = {
    list: BoardList;
    labels: Label[];
    members: Member[];
    onOpenCard: (cardId: number) => void;
    filter?: string;
};

// The board filter matches card titles and label names.
function matches(
    card: BoardList['cards'][number],
    labels: Label[],
    filter: string,
): boolean {
    return (
        card.title.toLowerCase().includes(filter) ||
        labels.some(
            (l) =>
                card.label_ids.includes(l.id) &&
                (l.name ?? '').toLowerCase().includes(filter),
        )
    );
}

export function ListColumn({
    list,
    labels,
    members,
    onOpenCard,
    filter = '',
}: Props) {
    const cardsRef = useListMotion<HTMLDivElement>();
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id: `l${list.id}`,
        data: { type: 'list' },
    });

    const [name, setName] = useState(list.name);
    const [adding, setAdding] = useState(false);
    const [title, setTitle] = useState('');
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => setName(list.name), [list.name]);

    const saveName = () => {
        const trimmed = name.trim();

        if (!trimmed || trimmed === list.name) {
            setName(list.name);

            return;
        }

        mutate('patch', `/lists/${list.id}`, { name: trimmed }, (props) => ({
            board: {
                ...props.board,
                lists: props.board.lists.map((l) =>
                    l.id === list.id ? { ...l, name: trimmed } : l,
                ),
            },
        }));
    };

    const addCard = (e: React.FormEvent) => {
        e.preventDefault();

        if (!title.trim()) {
            return;
        }

        const newTitle = title.trim();
        const listId = list.id;

        // The card appears straight away; the server gives it its real id.
        mutate(
            'post',
            `/lists/${listId}/cards`,
            { title: newTitle },
            (props) => ({
                board: {
                    ...props.board,
                    lists: props.board.lists.map((l) =>
                        l.id === listId
                            ? {
                                  ...l,
                                  cards: [
                                      ...l.cards,
                                      {
                                          id: nextTempId(),
                                          list_id: listId,
                                          title: newTitle,
                                          position: l.cards.length,
                                          due_at: null,
                                          completed_at: null,
                                          has_description: false,
                                          label_ids: [],
                                          member_ids: [],
                                          comments_count: 0,
                                          attachments_count: 0,
                                          checklist_items_count: 0,
                                          checklist_items_done_count: 0,
                                      },
                                  ],
                              }
                            : l,
                    ),
                },
            }),
        );
        setTitle('');
        requestAnimationFrame(() =>
            bottomRef.current?.scrollIntoView({ block: 'nearest' }),
        );
    };

    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            className={cn(
                'glass relative flex max-h-full w-[85vw] shrink-0 snap-center flex-col overflow-hidden rounded-[28px] sm:w-[19rem]',
                isDragging && 'opacity-40',
            )}
        >
            {list.color && (
                <div
                    aria-hidden
                    key={list.color}
                    className="pointer-events-none absolute inset-x-0 top-0 h-28 animate-in duration-500 ease-soft fade-in"
                    style={{
                        background: `linear-gradient(to bottom, ${accentHex[list.color]}38, transparent)`,
                    }}
                />
            )}
            <div
                className="relative flex cursor-grab items-center gap-1 px-3 pt-3 active:cursor-grabbing"
                {...attributes}
                {...listeners}
            >
                {list.color && (
                    <span
                        key={list.color}
                        aria-hidden
                        className="ml-2 size-2.5 shrink-0 animate-pop rounded-full"
                        style={{ background: accentHex[list.color] }}
                    />
                )}
                <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onBlur={saveName}
                    onKeyDown={(e) => {
                        // Keep keys here: Space/Enter on the header would otherwise start a keyboard drag.
                        e.stopPropagation();

                        if (e.key === 'Enter') {
                            e.currentTarget.blur();
                        }
                    }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                    aria-label="List name"
                    className="min-w-0 flex-1 rounded-xl bg-transparent px-2 py-1.5 text-lg outline-none focus:bg-tint/6 focus:ring-2 focus:ring-ember"
                />
                <span className="figure px-1 text-2xl text-dust">
                    {list.cards.length}
                </span>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 rounded-full"
                            aria-label="List actions"
                            onPointerDown={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                            onTouchStart={(e) => e.stopPropagation()}
                        >
                            <MoreHorizontal className="size-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => setAdding(true)}>
                            <Plus /> Add card
                        </DropdownMenuItem>
                        <div className="px-3 pt-2 pb-1 text-xs text-dust">
                            Colour
                        </div>
                        <div
                            className="flex flex-wrap gap-1.5 px-3 pb-2"
                            role="radiogroup"
                            aria-label="List colour"
                        >
                            {[null, ...Object.keys(accentHex)].map((color) => (
                                <button
                                    key={color ?? 'none'}
                                    role="radio"
                                    aria-checked={list.color === color}
                                    aria-label={color ?? 'No colour'}
                                    onClick={() =>
                                        mutate(
                                            'patch',
                                            `/lists/${list.id}`,
                                            { color },
                                            (props) => ({
                                                board: {
                                                    ...props.board,
                                                    lists: props.board.lists.map(
                                                        (l) =>
                                                            l.id === list.id
                                                                ? {
                                                                      ...l,
                                                                      color,
                                                                  }
                                                                : l,
                                                    ),
                                                },
                                            }),
                                        )
                                    }
                                    className={cn(
                                        'size-6 rounded-full ring-offset-2 ring-offset-popover transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ember focus-visible:outline-none',
                                        list.color === color &&
                                            'ring-2 ring-bone',
                                        color === null &&
                                            'border border-dashed border-tint/30',
                                    )}
                                    style={
                                        color
                                            ? { background: accentHex[color] }
                                            : undefined
                                    }
                                />
                            ))}
                        </div>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                            variant="destructive"
                            onSelect={async () => {
                                const ok = await confirmAction({
                                    title: `Delete "${list.name}"?`,
                                    description: list.cards.length
                                        ? `Its ${list.cards.length} ${list.cards.length === 1 ? 'card goes' : 'cards go'} with it. This cannot be undone.`
                                        : undefined,
                                    confirmLabel: 'Delete list',
                                    destructive: true,
                                });

                                if (ok) {
                                    mutate(
                                        'delete',
                                        `/lists/${list.id}`,
                                        {},
                                        (props) => ({
                                            board: {
                                                ...props.board,
                                                lists: props.board.lists.filter(
                                                    (l) => l.id !== list.id,
                                                ),
                                            },
                                        }),
                                    );
                                }
                            }}
                        >
                            <Trash2 /> Delete list
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            <SortableContext
                items={list.cards.map((c) => `c${c.id}`)}
                strategy={verticalListSortingStrategy}
            >
                <div
                    ref={cardsRef}
                    className="scroll-quiet relative flex min-h-3 flex-1 flex-col gap-2 overflow-y-auto px-3 py-3"
                >
                    {list.cards.map((card) => (
                        <CardTile
                            key={stableKey(
                                'card',
                                list.id,
                                card.title,
                                card.id,
                            )}
                            card={card}
                            labels={labels}
                            members={members}
                            onOpen={() => onOpenCard(card.id)}
                            dimmed={
                                filter !== '' && !matches(card, labels, filter)
                            }
                        />
                    ))}
                    <div ref={bottomRef} />
                </div>
            </SortableContext>

            <div className="relative px-3 pb-3">
                {adding ? (
                    <form onSubmit={addCard} className="animate-rise space-y-2">
                        <textarea
                            autoFocus
                            rows={2}
                            value={title}
                            placeholder="Card title, Enter to add"
                            onChange={(e) => setTitle(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    addCard(e);
                                }

                                if (e.key === 'Escape') {
                                    setAdding(false);
                                }
                            }}
                            className="w-full resize-none rounded-[18px] border border-tint/10 bg-tint/[0.06] p-3 text-[15px] outline-none placeholder:text-dust focus:ring-2 focus:ring-ember"
                        />
                        <div className="flex items-center gap-1">
                            <Button
                                type="submit"
                                size="sm"
                                disabled={!title.trim()}
                            >
                                Add card
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-8 rounded-full"
                                aria-label="Cancel"
                                onClick={() => setAdding(false)}
                            >
                                <X className="size-4" />
                            </Button>
                        </div>
                    </form>
                ) : (
                    <button
                        onClick={() => setAdding(true)}
                        className="flex h-11 w-full items-center gap-2 rounded-[18px] px-3 text-[15px] text-dust transition-colors hover:bg-tint/6 hover:text-bone focus-visible:ring-2 focus-visible:ring-ember focus-visible:outline-none"
                    >
                        <Plus className="size-4" /> Add a card
                    </button>
                )}
            </div>
        </div>
    );
}
