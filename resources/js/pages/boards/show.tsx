import {
    closestCorners,
    DndContext,
    DragOverlay,
    KeyboardSensor,
    MouseSensor,
    TouchSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import type {
    DragEndEvent,
    DragOverEvent,
    DragStartEvent,
} from '@dnd-kit/core';
import {
    arrayMove,
    horizontalListSortingStrategy,
    SortableContext,
    sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { Head, router, useForm } from '@inertiajs/react';
import { useConnectionStatus, useEcho } from '@laravel/echo-react';
import {
    Copy,
    Plus,
    Search,
    Settings2,
    Trash2,
    UserPlus,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { CardDialog } from '@/components/board/card-dialog';
import {
    Animated,
    setDragging,
    stableKey,
    useListMotion,
} from '@/components/motion';
import { confirmAction } from '@/components/confirm-dialog';
import { Hint } from '@/components/hint';
import { UserAvatar } from '@/components/user-avatar';
import { CardTileContent } from '@/components/board/card-tile';
import { ListColumn } from '@/components/board/list-column';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { boardTiles, labelColors } from '@/lib/board';
import { mutate, nextTempId } from '@/lib/optimistic';
import { cn, copyText } from '@/lib/utils';
import { dashboard } from '@/routes';
import type { Board, BoardList, CardDetail } from '@/types';

type Invitation = {
    id: number;
    email: string;
    url: string;
    expires_at: string;
};

type Props = {
    board: Board;
    invitations: Invitation[];
    card: CardDetail | null;
    colors: string[];
    labelColors: string[];
};

const keep = { preserveScroll: true, preserveState: true } as const;
const num = (id: string | number) => Number(String(id).slice(1));

export default function BoardShow({
    board,
    card,
    colors,
    labelColors: labelColorOptions,
    invitations,
}: Props) {
    // Local copy so drag and drop feels instant; the server copy wins on every reload.
    const [lists, setLists] = useState<BoardList[]>(board.lists);
    const [activeId, setActiveId] = useState<string | null>(null);
    const [name, setName] = useState(board.name);
    const [newList, setNewList] = useState('');
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [filter, setFilter] = useState('');
    const listsRef = useListMotion<HTMLDivElement>(260);
    const connection = useConnectionStatus();
    const live = connection === 'connected' || connection === 'connecting';
    const openCards = lists.reduce(
        (sum, l) => sum + l.cards.filter((c) => !c.completed_at).length,
        0,
    );

    useEffect(() => setLists(board.lists), [board.lists]);
    useEffect(() => setName(board.name), [board.name]);

    // Live updates: someone else changed this board, fetch the fresh state.
    // Someone else changed this board. If the open card was deleted, close it;
    // if you were removed from the board, go back to your boards.
    useEcho(
        `boards.${board.id}`,
        '.board.changed',
        () => {
            if (activeId) {
                return;
            }

            router.reload({
                only: ['board', 'card'],
                onHttpException: (response) => {
                    if (response.status === 404) {
                        toast('That card was deleted by someone else.');
                        router.visit(`/boards/${board.id}`, {
                            preserveScroll: true,
                        });
                    } else if (response.status === 403) {
                        toast('You no longer have access to that board.');
                        router.visit('/dashboard');
                    }

                    return false;
                },
            });
        },
        [board.id, activeId],
    );

    const sensors = useSensors(
        // Mouse: drag after a small move. Touch: press and hold, so swiping still scrolls.
        useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
        useSensor(TouchSensor, {
            activationConstraint: { delay: 220, tolerance: 8 },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        }),
    );

    const findListOfCard = (cardKey: string) =>
        lists.find((l) => l.cards.some((c) => `c${c.id}` === cardKey));
    const activeCard = activeId?.startsWith('c')
        ? findListOfCard(activeId)?.cards.find((c) => `c${c.id}` === activeId)
        : null;
    const activeList = activeId?.startsWith('l')
        ? lists.find((l) => `l${l.id}` === activeId)
        : null;

    const onDragStart = (e: DragStartEvent) => {
        setDragging(true);
        setActiveId(String(e.active.id));
    };

    // Cards hop between lists while dragging, so the drop target opens up a gap.
    const onDragOver = ({ active, over }: DragOverEvent) => {
        const activeKey = String(active.id);

        if (!over || !activeKey.startsWith('c')) {
            return;
        }

        const overKey = String(over.id);
        const from = findListOfCard(activeKey);
        const to = overKey.startsWith('l')
            ? lists.find((l) => `l${l.id}` === overKey)
            : findListOfCard(overKey);

        if (!from || !to || from.id === to.id) {
            return;
        }

        setLists((current) =>
            current.map((list) => {
                const moving = from.cards.find(
                    (c) => `c${c.id}` === activeKey,
                )!;

                if (list.id === from.id) {
                    return {
                        ...list,
                        cards: list.cards.filter((c) => c.id !== moving.id),
                    };
                }

                if (list.id === to.id) {
                    const overIndex = list.cards.findIndex(
                        (c) => `c${c.id}` === overKey,
                    );
                    const index =
                        overIndex === -1 ? list.cards.length : overIndex;
                    const cards = [...list.cards];
                    cards.splice(index, 0, { ...moving, list_id: list.id });

                    return { ...list, cards };
                }

                return list;
            }),
        );
    };

    const onDragEnd = ({ active, over }: DragEndEvent) => {
        setActiveId(null);
        // Let the drop settle before list animations take over again.
        setTimeout(() => setDragging(false), 350);
        const activeKey = String(active.id);

        if (!over) {
            setLists(board.lists);

            return;
        }

        const overKey = String(over.id);

        if (activeKey.startsWith('l')) {
            const fromIndex = lists.findIndex((l) => `l${l.id}` === activeKey);
            const overList = overKey.startsWith('l')
                ? overKey
                : `l${findListOfCard(overKey)?.id}`;
            const toIndex = lists.findIndex((l) => `l${l.id}` === overList);

            if (fromIndex !== toIndex && toIndex !== -1) {
                const next = arrayMove(lists, fromIndex, toIndex);
                setLists(next);
                mutate(
                    'put',
                    `/boards/${board.id}/lists/order`,
                    { ids: next.map((l) => l.id) },
                    (props) => ({ board: { ...props.board, lists: next } }),
                );
            }

            return;
        }

        const list = findListOfCard(activeKey);

        if (!list) {
            return;
        }

        const fromIndex = list.cards.findIndex((c) => `c${c.id}` === activeKey);
        const overIndex = list.cards.findIndex((c) => `c${c.id}` === overKey);
        const toIndex = overIndex === -1 ? fromIndex : overIndex;
        const cards = arrayMove(list.cards, fromIndex, toIndex);

        setLists((current) =>
            current.map((l) => (l.id === list.id ? { ...l, cards } : l)),
        );
        const moved = lists.map((l) =>
            l.id === list.id ? { ...l, cards } : l,
        );
        mutate(
            'put',
            `/cards/${num(activeKey)}/move`,
            { list_id: list.id, index: toIndex },
            (props) => ({ board: { ...props.board, lists: moved } }),
        );
    };

    // The dialog opens and closes at once. While the full card loads it shows
    // what the board already knows (title, labels, members, due date).
    const [openId, setOpenId] = useState<number | null>(card?.id ?? null);
    useEffect(() => setOpenId(card?.id ?? null), [card?.id]);

    const openCard = (cardId: number) => {
        setOpenId(cardId);
        router.visit(`/boards/${board.id}/cards/${cardId}`, {
            ...keep,
            only: ['card'],
        });
    };

    const closeCard = () => {
        setOpenId(null);
        router.visit(`/boards/${board.id}`, { ...keep, only: ['card'] });
    };

    const shownCard: CardDetail | null = (() => {
        if (openId === null) {
            return null;
        }

        if (card && card.id === openId) {
            return card;
        }

        const list = lists.find((l) => l.cards.some((c) => c.id === openId));
        const summary = list?.cards.find((c) => c.id === openId);

        return summary && list
            ? {
                  id: summary.id,
                  board_id: board.id,
                  list_id: list.id,
                  list_name: list.name,
                  title: summary.title,
                  description: null,
                  due_at: summary.due_at,
                  completed_at: summary.completed_at,
                  created_at: null,
                  creator: null,
                  labels: board.labels.filter((l) =>
                      summary.label_ids.includes(l.id),
                  ),
                  members: board.members.filter((m) =>
                      summary.member_ids.includes(m.id),
                  ),
                  checklists: [],
                  comments: [],
                  attachments: [],
              }
            : null;
    })();

    const saveName = () => {
        if (name.trim() && name !== board.name) {
            const newName = name.trim();
            mutate(
                'patch',
                `/boards/${board.id}`,
                { name: newName },
                (props) => ({ board: { ...props.board, name: newName } }),
            );
        } else {
            setName(board.name);
        }
    };

    const addList = (e: React.FormEvent) => {
        e.preventDefault();

        if (newList.trim()) {
            const listName = newList.trim();
            mutate(
                'post',
                `/boards/${board.id}/lists`,
                { name: listName },
                (props) => ({
                    board: {
                        ...props.board,
                        lists: [
                            ...props.board.lists,
                            {
                                id: nextTempId(),
                                name: listName,
                                color: null,
                                position: props.board.lists.length,
                                cards: [],
                            },
                        ],
                    },
                }),
            );
            setNewList('');
        }
    };

    return (
        <>
            <Head title={board.name} />
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                <header className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 pt-6 pb-5 sm:px-6 sm:pl-2">
                    <span
                        style={{ viewTransitionName: `board-icon-${board.id}` }}
                        className={cn(
                            'flex size-14 shrink-0 items-center justify-center rounded-[18px] bg-gradient-to-br text-xl font-semibold text-white',
                            boardTiles[board.color] ?? boardTiles.slate,
                        )}
                    >
                        {board.name[0]?.toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1 sm:flex-initial">
                        <input
                            value={name}
                            style={{
                                viewTransitionName: `board-name-${board.id}`,
                            }}
                            aria-label="Board name"
                            onChange={(e) => setName(e.target.value)}
                            onBlur={saveName}
                            onKeyDown={(e) =>
                                e.key === 'Enter' && e.currentTarget.blur()
                            }
                            className="field-sizing-content w-full max-w-[min(100%,36rem)] min-w-24 truncate rounded-xl bg-transparent px-1 text-2xl font-medium outline-none hover:bg-tint/5 focus:bg-tint/8 focus:ring-2 focus:ring-ember sm:text-3xl"
                        />
                        <p className="px-1 text-sm text-dust">
                            {openCards} open{' '}
                            {openCards === 1 ? 'card' : 'cards'} in{' '}
                            {lists.length}{' '}
                            {lists.length === 1 ? 'list' : 'lists'}
                        </p>
                    </div>

                    <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto">
                        {!live && (
                            <Hint label="Other people's changes show up after a reload until the connection is back.">
                                <span
                                    className="flex h-10 shrink-0 animate-in items-center gap-2 rounded-full border border-amber/40 px-3 text-xs text-amber-ink duration-300 fade-in"
                                    role="status"
                                >
                                    <span className="size-1.5 rounded-full bg-amber" />{' '}
                                    Live updates paused
                                </span>
                            </Hint>
                        )}
                        <Animated className="mr-1 hidden -space-x-2 md:flex">
                            {board.members.map((m) => (
                                <Hint key={m.id} label={m.name}>
                                    <UserAvatar
                                        user={m}
                                        className="size-10 text-xs ring-2 ring-paper"
                                    />
                                </Hint>
                            ))}
                        </Animated>
                        <label className="pill min-w-0 flex-1 cursor-text focus-within:border-tint/25 sm:w-56 sm:flex-none">
                            <Search className="size-4 shrink-0 text-dust" />
                            <span className="sr-only">Filter cards</span>
                            <input
                                value={filter}
                                onChange={(e) => setFilter(e.target.value)}
                                onKeyDown={(e) =>
                                    e.key === 'Escape' && setFilter('')
                                }
                                placeholder="Filter cards"
                                className="w-full bg-transparent outline-none placeholder:text-dust"
                            />
                        </label>
                        <button
                            className="pill max-sm:w-10 max-sm:justify-center max-sm:px-0"
                            onClick={() => setSettingsOpen(true)}
                            aria-label="Board settings"
                        >
                            <Settings2 className="size-4 shrink-0" />{' '}
                            <span className="max-sm:sr-only">
                                Board settings
                            </span>
                        </button>
                    </div>
                </header>

                <DndContext
                    id={`board-${board.id}`}
                    sensors={sensors}
                    collisionDetection={closestCorners}
                    onDragStart={onDragStart}
                    onDragOver={onDragOver}
                    onDragEnd={onDragEnd}
                    onDragCancel={() => {
                        setActiveId(null);
                        setLists(board.lists);
                        setTimeout(() => setDragging(false), 350);
                    }}
                >
                    <div
                        ref={listsRef}
                        className="flex min-h-0 flex-1 snap-x snap-mandatory items-start gap-4 overflow-x-auto overflow-y-hidden px-4 pb-4 sm:snap-none sm:pr-6 sm:pl-2"
                    >
                        <SortableContext
                            items={lists.map((l) => `l${l.id}`)}
                            strategy={horizontalListSortingStrategy}
                        >
                            {lists.map((list) => (
                                <ListColumn
                                    key={stableKey(
                                        'list',
                                        board.id,
                                        list.name,
                                        list.id,
                                    )}
                                    list={list}
                                    labels={board.labels}
                                    members={board.members}
                                    onOpenCard={openCard}
                                    filter={filter.trim().toLowerCase()}
                                />
                            ))}
                        </SortableContext>

                        <form
                            onSubmit={addList}
                            className="w-[85vw] shrink-0 snap-center sm:w-[19rem]"
                        >
                            <label className="flex h-14 items-center gap-3 rounded-[28px] border border-dashed border-tint/15 px-5 text-dust transition-colors focus-within:border-tint/30 focus-within:text-bone hover:border-tint/30">
                                <Plus className="size-5 shrink-0" />
                                <span className="sr-only">New list name</span>
                                <input
                                    value={newList}
                                    onChange={(e) => setNewList(e.target.value)}
                                    placeholder="Add a list"
                                    className="flex-1 bg-transparent text-[15px] text-bone outline-none placeholder:text-dust"
                                />
                            </label>
                        </form>
                    </div>

                    <DragOverlay>
                        {activeCard && (
                            <div className="w-[17.5rem] rotate-2 animate-in rounded-[18px] border border-tint/10 bg-raised p-3.5 shadow-2xl duration-200 ease-soft zoom-in-[1.03]">
                                <CardTileContent
                                    card={activeCard}
                                    labels={board.labels}
                                    members={board.members}
                                />
                            </div>
                        )}
                        {activeList && (
                            <div className="glass w-[19rem] rotate-1 truncate rounded-[28px] px-5 py-4 text-lg shadow-2xl">
                                {activeList.name}
                            </div>
                        )}
                    </DragOverlay>
                </DndContext>
            </div>

            <CardDialog
                card={shownCard}
                loading={shownCard !== null && shownCard !== card}
                board={board}
                onClose={closeCard}
            />
            <BoardSettings
                board={board}
                invitations={invitations}
                colors={colors}
                labelColorOptions={labelColorOptions}
                open={settingsOpen}
                onOpenChange={setSettingsOpen}
            />
        </>
    );
}

function BoardSettings({
    board,
    invitations,
    colors,
    labelColorOptions,
    open,
    onOpenChange,
}: {
    board: Board;
    invitations: Invitation[];
    colors: string[];
    labelColorOptions: string[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const invite = useForm({ email: '' });

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Board settings</DialogTitle>
                    <DialogDescription className="text-dust">
                        Colour, labels and who has access.
                    </DialogDescription>
                </DialogHeader>

                <section className="space-y-3">
                    <h3 className="font-medium">Colour</h3>
                    <div className="flex flex-wrap gap-2">
                        {colors.map((color) => (
                            <button
                                key={color}
                                aria-label={color}
                                onClick={() =>
                                    mutate(
                                        'patch',
                                        `/boards/${board.id}`,
                                        { color },
                                        (props) => ({
                                            board: { ...props.board, color },
                                        }),
                                    )
                                }
                                className={cn(
                                    'size-10 rounded-[12px] bg-gradient-to-br ring-offset-2 ring-offset-surface',
                                    boardTiles[color],
                                    board.color === color && 'ring-2 ring-bone',
                                )}
                            />
                        ))}
                    </div>
                </section>

                <section className="space-y-2">
                    <h3 className="font-medium">Labels</h3>
                    <Animated as="ul" className="space-y-1.5">
                        {board.labels.map((label) => (
                            <li
                                key={stableKey(
                                    'label',
                                    board.id,
                                    label.color,
                                    label.id,
                                )}
                                className="flex items-center gap-2"
                            >
                                <span
                                    className={cn(
                                        'h-8 w-10 shrink-0 rounded-full',
                                        labelColors[label.color],
                                    )}
                                />
                                <input
                                    disabled={label.id < 0}
                                    maxLength={50}
                                    defaultValue={label.name ?? ''}
                                    aria-label="Label name"
                                    placeholder="No name"
                                    onBlur={(e) =>
                                        e.target.value !== (label.name ?? '') &&
                                        mutate(
                                            'patch',
                                            `/labels/${label.id}`,
                                            { name: e.target.value || null },
                                            (props) => ({
                                                board: {
                                                    ...props.board,
                                                    labels: props.board.labels.map(
                                                        (l) =>
                                                            l.id === label.id
                                                                ? {
                                                                      ...l,
                                                                      name:
                                                                          e
                                                                              .target
                                                                              .value ||
                                                                          null,
                                                                  }
                                                                : l,
                                                    ),
                                                },
                                            }),
                                        )
                                    }
                                    className="h-9 flex-1 rounded-full border border-tint/12 bg-transparent px-3 text-sm outline-none focus:ring-2 focus:ring-ember"
                                />
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-8"
                                    aria-label={`Delete ${label.name ?? label.color} label`}
                                    onClick={() =>
                                        mutate(
                                            'delete',
                                            `/labels/${label.id}`,
                                            {},
                                            (props) => ({
                                                board: {
                                                    ...props.board,
                                                    labels: props.board.labels.filter(
                                                        (l) =>
                                                            l.id !== label.id,
                                                    ),
                                                },
                                            }),
                                        )
                                    }
                                >
                                    <X className="size-4" />
                                </Button>
                            </li>
                        ))}
                    </Animated>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="mr-1 text-sm text-dust">
                            Add a label
                        </span>
                        {labelColorOptions.map((color) => (
                            <button
                                key={color}
                                onClick={() =>
                                    mutate(
                                        'post',
                                        `/boards/${board.id}/labels`,
                                        { color },
                                        (props) => ({
                                            board: {
                                                ...props.board,
                                                labels: [
                                                    ...props.board.labels,
                                                    {
                                                        id: nextTempId(),
                                                        name: null,
                                                        color,
                                                    },
                                                ],
                                            },
                                        }),
                                    )
                                }
                                aria-label={`Add ${color} label`}
                                className={cn(
                                    'flex size-7 items-center justify-center rounded-full transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-bone focus-visible:outline-none',
                                    labelColors[color],
                                )}
                            >
                                <Plus className="mx-auto size-3" />
                            </button>
                        ))}
                    </div>
                </section>

                <section className="space-y-2">
                    <h3 className="font-medium">Members</h3>
                    <Animated as="ul" className="space-y-1">
                        {board.members.map((m) => (
                            <li
                                key={m.id}
                                className="flex items-center gap-2 text-sm"
                            >
                                <UserAvatar
                                    user={m}
                                    className="size-8 text-xs"
                                />
                                <span className="min-w-0 flex-1 truncate">
                                    {m.name}{' '}
                                    <span className="text-dust">{m.email}</span>
                                </span>
                                {m.role === 'owner' ? (
                                    <span className="text-xs text-dust">
                                        Owner
                                    </span>
                                ) : (
                                    board.is_owner && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="text-dust"
                                            onClick={async () =>
                                                (await confirmAction({
                                                    title: `Remove ${m.name}?`,
                                                    description:
                                                        'They lose access to this board and are unassigned from its cards.',
                                                    confirmLabel: 'Remove',
                                                    destructive: true,
                                                })) &&
                                                router.delete(
                                                    `/boards/${board.id}/members/${m.id}`,
                                                    keep,
                                                )
                                            }
                                        >
                                            Remove
                                        </Button>
                                    )
                                )}
                            </li>
                        ))}
                    </Animated>
                    {board.is_owner && (
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                invite.post(`/boards/${board.id}/members`, {
                                    ...keep,
                                    onSuccess: () => invite.reset(),
                                });
                            }}
                            className="flex gap-2"
                        >
                            <div className="flex-1">
                                <Input
                                    type="email"
                                    placeholder="Email address"
                                    aria-label="Email address to invite"
                                    value={invite.data.email}
                                    onChange={(e) =>
                                        invite.setData('email', e.target.value)
                                    }
                                />
                                <InputError
                                    message={invite.errors.email}
                                    className="mt-1"
                                />
                            </div>
                            <Button
                                type="submit"
                                disabled={
                                    invite.processing || !invite.data.email
                                }
                            >
                                <UserPlus className="size-4" /> Invite
                            </Button>
                        </form>
                    )}
                </section>

                {board.is_owner && (
                    <p className="-mt-2 text-xs text-dust">
                        People without an account get an invite link that works
                        for 14 days.
                    </p>
                )}

                {board.is_owner && invitations.length > 0 && (
                    <section className="space-y-2">
                        <h3 className="font-medium">Pending invites</h3>
                        <Animated as="ul" className="space-y-1">
                            {invitations.map((inv) => (
                                <li
                                    key={inv.id}
                                    className="flex items-center gap-2 text-sm"
                                >
                                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-dashed border-tint/25 text-dust">
                                        <UserPlus className="size-3.5" />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate">
                                            {inv.email}
                                        </span>
                                        <span
                                            className="block text-xs text-dust"
                                            suppressHydrationWarning
                                        >
                                            Expires{' '}
                                            {new Date(
                                                inv.expires_at,
                                            ).toLocaleDateString(undefined, {
                                                day: 'numeric',
                                                month: 'short',
                                            })}
                                        </span>
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={async () => {
                                            if (await copyText(inv.url)) {
                                                toast.success(
                                                    'Invite link copied.',
                                                );
                                            } else {
                                                toast(
                                                    'Copy this link: ' +
                                                        inv.url,
                                                    { duration: 15000 },
                                                );
                                            }
                                        }}
                                    >
                                        <Copy className="size-3.5" /> Copy link
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="size-8"
                                        aria-label={`Revoke the invite for ${inv.email}`}
                                        onClick={() =>
                                            router.delete(
                                                `/invitations/${inv.id}`,
                                                {
                                                    preserveScroll: true,
                                                    preserveState: true,
                                                },
                                            )
                                        }
                                    >
                                        <X className="size-4" />
                                    </Button>
                                </li>
                            ))}
                        </Animated>
                    </section>
                )}

                {board.is_owner && (
                    <section className="border-t pt-4">
                        <Button
                            variant="destructive"
                            onClick={async () =>
                                (await confirmAction({
                                    title: `Delete "${board.name}"?`,
                                    description:
                                        'All its lists, cards and files are deleted. This cannot be undone.',
                                    confirmLabel: 'Delete board',
                                    destructive: true,
                                })) && router.delete(`/boards/${board.id}`)
                            }
                        >
                            <Trash2 className="size-4" /> Delete board
                        </Button>
                    </section>
                )}
            </DialogContent>
        </Dialog>
    );
}

BoardShow.layout = {
    breadcrumbs: [{ title: 'Boards', href: dashboard() }],
};
