import { router, usePage } from '@inertiajs/react';
import {
    AlignLeft,
    CheckSquare,
    Clock,
    MessageSquare,
    Paperclip,
    Tag,
    Trash2,
    Users,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DueDatePicker } from '@/components/board/due-date-picker';
import { confirmAction } from '@/components/confirm-dialog';
import { Hint } from '@/components/hint';
import { Animated, stableKey } from '@/components/motion';
import { UserAvatar } from '@/components/user-avatar';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import { dueState, formatBytes, labelColors } from '@/lib/board';
import { mutate, nextTempId, patchCard } from '@/lib/optimistic';
import { cn } from '@/lib/utils';
import type { Board, CardDetail } from '@/types';

const keep = { preserveScroll: true, preserveState: true } as const;

function Section({
    icon: Icon,
    title,
    children,
    action,
}: {
    icon: typeof Tag;
    title: string;
    children: React.ReactNode;
    action?: React.ReactNode;
}) {
    return (
        <section className="space-y-2">
            <div className="flex items-center gap-2">
                <Icon className="size-4 text-dust" />
                <h3 className="min-w-0 font-medium [overflow-wrap:anywhere]">
                    {title}
                </h3>
                <div className="ml-auto shrink-0">{action}</div>
            </div>
            <div className="pl-6">{children}</div>
        </section>
    );
}

// Long comments start folded so one essay does not push everything else away.
function CommentBody({ body }: { body: string }) {
    const [open, setOpen] = useState(false);
    const long = body.length > 600;

    return (
        <div className="mt-1.5 rounded-[18px] bg-tint/[0.05] px-4 py-2.5">
            <p
                className={cn(
                    'leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap',
                    long && !open && 'line-clamp-6',
                )}
            >
                {body}
            </p>
            {long && (
                <button
                    onClick={() => setOpen(!open)}
                    className="mt-1 text-xs text-dust hover:text-bone focus-visible:underline focus-visible:outline-none"
                >
                    {open ? 'Show less' : 'Show all'}
                </button>
            )}
        </div>
    );
}

function InlineAdd({
    placeholder,
    onAdd,
}: {
    placeholder: string;
    onAdd: (value: string) => void;
}) {
    const [value, setValue] = useState('');

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();

                if (value.trim()) {
                    onAdd(value.trim());
                    setValue('');
                }
            }}
        >
            <input
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={placeholder}
                className="h-10 w-full rounded-full border border-tint/12 bg-transparent px-4 text-sm outline-none placeholder:text-dust focus:ring-2 focus:ring-ember"
            />
        </form>
    );
}

export function CardDialog({
    card,
    board,
    onClose,
    loading = false,
}: {
    card: CardDetail | null;
    board: Board;
    onClose: () => void;
    loading?: boolean;
}) {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [editingDescription, setEditingDescription] = useState(false);
    const [comment, setComment] = useState('');
    const fileInput = useRef<HTMLInputElement>(null);
    const me = usePage().props.auth.user;

    const [titleFocused, setTitleFocused] = useState(false);
    const [upload, setUpload] = useState<{
        count: number;
        percent: number;
    } | null>(null);
    const maxUploadBytes =
        (usePage().props as { maxUploadBytes?: number }).maxUploadBytes ??
        20 * 1024 * 1024;

    // Take in changes from others, but never over something you are typing.
    useEffect(() => {
        if (card && !titleFocused) {
            setTitle(card.title);
        }
    }, [card?.id, card?.title]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (card && !editingDescription) {
            setDescription(card.description ?? '');
        }
    }, [card?.id, card?.description]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => setEditingDescription(false), [card?.id]);

    if (!card) {
        return null;
    }

    const id = card.id;
    const cardLabelIds = card.labels.map((l) => l.id);
    const cardMemberIds = card.members.map((m) => m.id);
    // The board's order, never the order things were added in.
    const shownLabels = board.labels.filter((l) => cardLabelIds.includes(l.id));
    const shownMembers = board.members.filter((m) =>
        cardMemberIds.includes(m.id),
    );

    // Every edit shows at once; the server confirms in the background.
    const update = (data: {
        title?: string;
        description?: string | null;
        due_at?: string | null;
        completed?: boolean;
    }) =>
        mutate('patch', `/cards/${id}`, data, (props) =>
            patchCard(
                props,
                id,
                () => ({
                    ...('title' in data ? { title: data.title } : {}),
                    ...('description' in data
                        ? { description: data.description ?? null }
                        : {}),
                    ...('due_at' in data
                        ? { due_at: data.due_at ?? null }
                        : {}),
                    ...('completed' in data
                        ? {
                              completed_at: data.completed
                                  ? new Date().toISOString()
                                  : null,
                          }
                        : {}),
                }),
                () => ({
                    ...('title' in data ? { title: data.title } : {}),
                    ...('description' in data
                        ? { has_description: !!data.description }
                        : {}),
                    ...('due_at' in data
                        ? { due_at: data.due_at ?? null }
                        : {}),
                    ...('completed' in data
                        ? {
                              completed_at: data.completed
                                  ? new Date().toISOString()
                                  : null,
                          }
                        : {}),
                }),
            ),
        );

    const toggleLabel = (labelId: number) => {
        const on = cardLabelIds.includes(labelId);
        mutate('put', `/cards/${id}/labels/${labelId}`, {}, (props) =>
            patchCard(
                props,
                id,
                (c) => ({
                    labels: on
                        ? c.labels.filter((l) => l.id !== labelId)
                        : [
                              ...c.labels,
                              ...props.board.labels.filter(
                                  (l) => l.id === labelId,
                              ),
                          ],
                }),
                (c) => ({
                    label_ids: on
                        ? c.label_ids.filter((x) => x !== labelId)
                        : [...c.label_ids, labelId],
                }),
            ),
        );
    };

    const toggleMember = (memberId: number) => {
        const on = cardMemberIds.includes(memberId);
        mutate('put', `/cards/${id}/members/${memberId}`, {}, (props) =>
            patchCard(
                props,
                id,
                (c) => ({
                    members: on
                        ? c.members.filter((m) => m.id !== memberId)
                        : [
                              ...c.members,
                              ...props.board.members.filter(
                                  (m) => m.id === memberId,
                              ),
                          ],
                }),
                (c) => ({
                    member_ids: on
                        ? c.member_ids.filter((x) => x !== memberId)
                        : [...c.member_ids, memberId],
                }),
            ),
        );
    };

    const toggleItem = (itemId: number, done: boolean) =>
        mutate(
            'patch',
            `/checklist-items/${itemId}`,
            { is_done: done },
            (props) =>
                patchCard(
                    props,
                    id,
                    (c) => ({
                        checklists: c.checklists.map((cl) => ({
                            ...cl,
                            items: cl.items.map((i) =>
                                i.id === itemId ? { ...i, is_done: done } : i,
                            ),
                        })),
                    }),
                    (c) => ({
                        checklist_items_done_count:
                            c.checklist_items_done_count + (done ? 1 : -1),
                    }),
                ),
        );

    const addItem = (checklistId: number, body: string) =>
        mutate('post', `/checklists/${checklistId}/items`, { body }, (props) =>
            patchCard(
                props,
                id,
                (c) => ({
                    checklists: c.checklists.map((cl) =>
                        cl.id === checklistId
                            ? {
                                  ...cl,
                                  items: [
                                      ...cl.items,
                                      {
                                          id: nextTempId(),
                                          body,
                                          is_done: false,
                                      },
                                  ],
                              }
                            : cl,
                    ),
                }),
                (c) => ({ checklist_items_count: c.checklist_items_count + 1 }),
            ),
        );

    const removeItem = (itemId: number, wasDone: boolean) =>
        mutate('delete', `/checklist-items/${itemId}`, {}, (props) =>
            patchCard(
                props,
                id,
                (c) => ({
                    checklists: c.checklists.map((cl) => ({
                        ...cl,
                        items: cl.items.filter((i) => i.id !== itemId),
                    })),
                }),
                (c) => ({
                    checklist_items_count: c.checklist_items_count - 1,
                    checklist_items_done_count:
                        c.checklist_items_done_count - (wasDone ? 1 : 0),
                }),
            ),
        );

    const addChecklist = () =>
        mutate(
            'post',
            `/cards/${id}/checklists`,
            { title: 'Checklist' },
            (props) =>
                patchCard(props, id, (c) => ({
                    checklists: [
                        ...c.checklists,
                        { id: nextTempId(), title: 'Checklist', items: [] },
                    ],
                })),
        );

    const removeChecklist = (checklistId: number) =>
        mutate('delete', `/checklists/${checklistId}`, {}, (props) => {
            const list = props.card?.checklists.find(
                (cl) => cl.id === checklistId,
            );
            const total = list?.items.length ?? 0;
            const done = list?.items.filter((i) => i.is_done).length ?? 0;

            return patchCard(
                props,
                id,
                (c) => ({
                    checklists: c.checklists.filter(
                        (cl) => cl.id !== checklistId,
                    ),
                }),
                (c) => ({
                    checklist_items_count: c.checklist_items_count - total,
                    checklist_items_done_count:
                        c.checklist_items_done_count - done,
                }),
            );
        });

    const addComment = (body: string) =>
        mutate('post', `/cards/${id}/comments`, { body }, (props) =>
            patchCard(
                props,
                id,
                (c) => ({
                    comments: [
                        {
                            id: nextTempId(),
                            body,
                            user: {
                                id: me.id,
                                name: me.name,
                                avatar: me.avatar ?? null,
                            },
                            created_at: new Date().toISOString(),
                            can_delete: true,
                        },
                        ...c.comments,
                    ],
                }),
                (c) => ({ comments_count: c.comments_count + 1 }),
            ),
        );

    const removeComment = (commentId: number) =>
        mutate('delete', `/comments/${commentId}`, {}, (props) =>
            patchCard(
                props,
                id,
                (c) => ({
                    comments: c.comments.filter((x) => x.id !== commentId),
                }),
                (c) => ({ comments_count: c.comments_count - 1 }),
            ),
        );

    const removeAttachment = (attachmentId: number) =>
        mutate('delete', `/attachments/${attachmentId}`, {}, (props) =>
            patchCard(
                props,
                id,
                (c) => ({
                    attachments: c.attachments.filter(
                        (a) => a.id !== attachmentId,
                    ),
                }),
                (c) => ({ attachments_count: c.attachments_count - 1 }),
            ),
        );
    const due = dueState(card.due_at, card.completed_at);

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent
                className="max-h-[90vh] overflow-y-auto rounded-[32px] p-7 sm:max-w-3xl"
                onOpenAutoFocus={(e) => e.preventDefault()}
            >
                <DialogTitle className="sr-only">{card.title}</DialogTitle>
                <DialogDescription className="sr-only">
                    Card details
                </DialogDescription>

                <div className="space-y-1 pr-6">
                    <textarea
                        value={title}
                        rows={1}
                        onChange={(e) => setTitle(e.target.value)}
                        onFocus={() => setTitleFocused(true)}
                        onBlur={() => {
                            setTitleFocused(false);

                            if (title.trim() && title !== card.title) {
                                update({ title: title.trim() });
                            } else {
                                setTitle(card.title);
                            }
                        }}
                        maxLength={500}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                e.currentTarget.blur();
                            }
                        }}
                        aria-label="Card title"
                        className={cn(
                            'field-sizing-content w-full resize-none rounded-xl bg-transparent px-1 font-medium [overflow-wrap:anywhere] outline-none focus:bg-tint/6 focus:ring-2 focus:ring-ember',
                            title.length > 120 ? 'text-lg' : 'text-2xl',
                        )}
                    />
                    <p className="truncate px-1 text-sm text-dust">
                        In <span className="text-bone">{card.list_name}</span>
                        {card.creator && <>, added by {card.creator}</>}
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_200px]">
                    <div className="min-w-0 space-y-6">
                        {/* Labels, members, due date */}
                        <div className="flex flex-wrap gap-6 *:max-w-full *:min-w-0">
                            {shownLabels.length > 0 && (
                                <div>
                                    <p className="mb-1.5 text-sm text-dust">
                                        Labels
                                    </p>
                                    <Animated className="flex flex-wrap gap-1">
                                        {shownLabels.map((l) => (
                                            <span
                                                key={l.id}
                                                className={cn(
                                                    'h-7 max-w-full min-w-12 truncate rounded-full px-3 text-xs leading-7 font-medium',
                                                    labelColors[l.color],
                                                )}
                                            >
                                                {l.name}
                                            </span>
                                        ))}
                                    </Animated>
                                </div>
                            )}
                            {shownMembers.length > 0 && (
                                <div>
                                    <p className="mb-1.5 text-sm text-dust">
                                        Members
                                    </p>
                                    <Animated className="flex gap-1">
                                        {shownMembers.map((m) => (
                                            <span
                                                key={m.id}
                                                className="inline-flex"
                                            >
                                                <Hint label={m.name}>
                                                    <UserAvatar
                                                        user={m}
                                                        className="size-8 text-xs"
                                                    />
                                                </Hint>
                                            </span>
                                        ))}
                                    </Animated>
                                </div>
                            )}
                            {card.due_at && (
                                <div>
                                    <p className="mb-1.5 text-sm text-dust">
                                        Due
                                    </p>
                                    <div className="flex h-8 items-center gap-2 text-sm">
                                        <span className="tabular-nums">
                                            {new Date(
                                                card.due_at,
                                            ).toLocaleString(undefined, {
                                                dateStyle: 'medium',
                                                timeStyle: 'short',
                                            })}
                                        </span>
                                        {due === 'overdue' && (
                                            <span className="rounded-full bg-ember px-2 py-0.5 text-xs text-night">
                                                Overdue
                                            </span>
                                        )}
                                        {due === 'soon' && (
                                            <span className="rounded-full bg-amber px-2 py-0.5 text-xs text-night">
                                                Due soon
                                            </span>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {loading ? (
                            <div
                                className="space-y-6"
                                aria-busy="true"
                                aria-label="Loading card"
                            >
                                <div className="h-20 animate-pulse rounded-[18px] bg-tint/[0.05]" />
                                <div className="h-28 animate-pulse rounded-[18px] bg-tint/[0.04]" />
                                <div className="h-12 animate-pulse rounded-[18px] bg-tint/[0.04]" />
                            </div>
                        ) : (
                            <div className="animate-in space-y-6 duration-300 ease-soft fade-in">
                                <Section icon={AlignLeft} title="Description">
                                    {editingDescription ? (
                                        <div className="animate-rise space-y-2">
                                            <textarea
                                                autoFocus
                                                rows={6}
                                                aria-label="Description"
                                                value={description}
                                                onChange={(e) =>
                                                    setDescription(
                                                        e.target.value,
                                                    )
                                                }
                                                className="field-sizing-content min-h-32 w-full resize-none rounded-[18px] border border-tint/12 bg-tint/[0.04] p-3 text-sm leading-relaxed outline-none focus:ring-2 focus:ring-ember"
                                            />
                                            <div className="flex gap-2">
                                                <Button
                                                    size="sm"
                                                    onClick={() => {
                                                        update({
                                                            description:
                                                                description.trim() ||
                                                                null,
                                                        });
                                                        setEditingDescription(
                                                            false,
                                                        );
                                                    }}
                                                >
                                                    Save
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={() => {
                                                        setDescription(
                                                            card.description ??
                                                                '',
                                                        );
                                                        setEditingDescription(
                                                            false,
                                                        );
                                                    }}
                                                >
                                                    Cancel
                                                </Button>
                                            </div>
                                        </div>
                                    ) : (
                                        <button
                                            onClick={() =>
                                                setEditingDescription(true)
                                            }
                                            className={cn(
                                                'w-full rounded-[18px] p-3 text-left text-sm leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap transition-colors hover:bg-tint/6',
                                                !card.description &&
                                                    'bg-tint/[0.04] text-dust',
                                            )}
                                        >
                                            {card.description ||
                                                'Add a more detailed description…'}
                                        </button>
                                    )}
                                </Section>

                                <Animated className="space-y-6 empty:hidden">
                                    {card.checklists.map((checklist) => {
                                        const done = checklist.items.filter(
                                            (i) => i.is_done,
                                        ).length;
                                        const pct = checklist.items.length
                                            ? Math.round(
                                                  (done /
                                                      checklist.items.length) *
                                                      100,
                                              )
                                            : 0;

                                        return (
                                            <Section
                                                key={stableKey(
                                                    'checklist',
                                                    card.id,
                                                    checklist.title,
                                                    checklist.id,
                                                )}
                                                icon={CheckSquare}
                                                title={checklist.title}
                                                action={
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="rounded-full font-normal text-dust hover:text-bone"
                                                        onClick={async () =>
                                                            (await confirmAction(
                                                                {
                                                                    title: `Delete "${checklist.title}"?`,
                                                                    description: `Its ${checklist.items.length} items go with it.`,
                                                                    confirmLabel:
                                                                        'Delete checklist',
                                                                    destructive: true,
                                                                },
                                                            )) &&
                                                            removeChecklist(
                                                                checklist.id,
                                                            )
                                                        }
                                                    >
                                                        Delete
                                                    </Button>
                                                }
                                            >
                                                <div className="mb-2 flex items-center gap-2">
                                                    <span className="w-9 text-xs text-dust tabular-nums">
                                                        {pct}%
                                                    </span>
                                                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-tint/8">
                                                        <div
                                                            className={cn(
                                                                'h-full rounded-full transition-[width,background-color] duration-500 ease-soft',
                                                                pct === 100
                                                                    ? 'bg-lime'
                                                                    : 'bg-ember',
                                                            )}
                                                            style={{
                                                                width: `${pct}%`,
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                                <Animated
                                                    as="ul"
                                                    className="mb-2 space-y-1"
                                                >
                                                    {checklist.items.map(
                                                        (item) => (
                                                            <li
                                                                key={stableKey(
                                                                    'item',
                                                                    checklist.id,
                                                                    item.body,
                                                                    item.id,
                                                                )}
                                                                className="group flex items-center gap-2.5 rounded-xl px-2 py-1 transition-colors hover:bg-tint/5"
                                                            >
                                                                <Checkbox
                                                                    disabled={
                                                                        item.id <
                                                                        0
                                                                    }
                                                                    checked={
                                                                        item.is_done
                                                                    }
                                                                    onCheckedChange={(
                                                                        v,
                                                                    ) =>
                                                                        toggleItem(
                                                                            item.id,
                                                                            v ===
                                                                                true,
                                                                        )
                                                                    }
                                                                />
                                                                <span
                                                                    className={cn(
                                                                        'min-w-0 flex-1 text-sm [overflow-wrap:anywhere] transition-colors duration-300 ease-soft',
                                                                        item.is_done &&
                                                                            'text-dust line-through',
                                                                    )}
                                                                >
                                                                    {item.body}
                                                                </span>
                                                                <button
                                                                    disabled={
                                                                        item.id <
                                                                        0
                                                                    }
                                                                    className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                                                                    onClick={() =>
                                                                        removeItem(
                                                                            item.id,
                                                                            item.is_done,
                                                                        )
                                                                    }
                                                                    aria-label="Delete item"
                                                                >
                                                                    <X className="size-3.5 text-dust" />
                                                                </button>
                                                            </li>
                                                        ),
                                                    )}
                                                </Animated>
                                                <InlineAdd
                                                    placeholder="Add an item"
                                                    onAdd={(body) =>
                                                        addItem(
                                                            checklist.id,
                                                            body,
                                                        )
                                                    }
                                                />
                                            </Section>
                                        );
                                    })}
                                </Animated>

                                {card.attachments.length > 0 && (
                                    <Section
                                        icon={Paperclip}
                                        title="Attachments"
                                    >
                                        <Animated as="ul" className="space-y-2">
                                            {card.attachments.map((a) => (
                                                <li
                                                    key={a.id}
                                                    className="flex items-center gap-3"
                                                >
                                                    <a
                                                        href={a.url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-tint/6 text-xs text-dust"
                                                    >
                                                        {a.is_image ? (
                                                            <img
                                                                src={a.url}
                                                                alt=""
                                                                className="size-full object-cover"
                                                            />
                                                        ) : (
                                                            (a.name
                                                                .split('.')
                                                                .pop() ??
                                                            'file')
                                                        )}
                                                    </a>
                                                    <div className="min-w-0 flex-1">
                                                        <a
                                                            href={a.url}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="block truncate text-sm font-medium hover:underline"
                                                        >
                                                            {a.name}
                                                        </a>
                                                        <p className="truncate text-xs text-dust">
                                                            {formatBytes(
                                                                a.size,
                                                            )}
                                                            {a.user && (
                                                                <>, {a.user}</>
                                                            )}
                                                        </p>
                                                    </div>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-8"
                                                        aria-label={`Delete ${a.name}`}
                                                        onClick={async () =>
                                                            (await confirmAction(
                                                                {
                                                                    title: `Delete ${a.name}?`,
                                                                    confirmLabel:
                                                                        'Delete file',
                                                                    destructive: true,
                                                                },
                                                            )) &&
                                                            removeAttachment(
                                                                a.id,
                                                            )
                                                        }
                                                    >
                                                        <Trash2 className="size-4" />
                                                    </Button>
                                                </li>
                                            ))}
                                        </Animated>
                                    </Section>
                                )}

                                <Section icon={MessageSquare} title="Comments">
                                    <form
                                        className="mb-3 space-y-2"
                                        onSubmit={(e) => {
                                            e.preventDefault();

                                            if (comment.trim()) {
                                                addComment(comment.trim());
                                                setComment('');
                                            }
                                        }}
                                    >
                                        <textarea
                                            rows={2}
                                            value={comment}
                                            onChange={(e) =>
                                                setComment(e.target.value)
                                            }
                                            placeholder="Write a comment…"
                                            aria-label="New comment"
                                            onKeyDown={(e) => {
                                                if (
                                                    e.key === 'Enter' &&
                                                    (e.metaKey || e.ctrlKey)
                                                ) {
                                                    e.currentTarget.form?.requestSubmit();
                                                }
                                            }}
                                            className="field-sizing-content min-h-12 w-full resize-none rounded-[18px] border border-tint/12 bg-tint/[0.04] p-3 text-sm outline-none placeholder:text-dust focus:ring-2 focus:ring-ember"
                                        />
                                        {comment.trim() && (
                                            <Button size="sm" type="submit">
                                                Comment
                                            </Button>
                                        )}
                                    </form>
                                    <Animated as="ul" className="space-y-3">
                                        {card.comments.map((c) => (
                                            <li
                                                key={stableKey(
                                                    'comment',
                                                    card.id,
                                                    c.body,
                                                    c.id,
                                                )}
                                                className="flex gap-3 text-sm"
                                            >
                                                <UserAvatar
                                                    user={
                                                        c.user ?? { name: '?' }
                                                    }
                                                    className="mt-0.5 size-8 text-xs"
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-baseline gap-2">
                                                        <span className="min-w-0 truncate font-medium">
                                                            {c.user?.name ??
                                                                'Deleted user'}
                                                        </span>
                                                        <span className="shrink-0 text-xs text-dust">
                                                            {c.created_at &&
                                                                new Date(
                                                                    c.created_at,
                                                                ).toLocaleString(
                                                                    undefined,
                                                                    {
                                                                        dateStyle:
                                                                            'medium',
                                                                        timeStyle:
                                                                            'short',
                                                                    },
                                                                )}
                                                        </span>
                                                        {c.can_delete && (
                                                            <button
                                                                className="text-xs text-dust hover:text-destructive-foreground"
                                                                onClick={() =>
                                                                    removeComment(
                                                                        c.id,
                                                                    )
                                                                }
                                                            >
                                                                Delete
                                                            </button>
                                                        )}
                                                    </div>
                                                    <CommentBody
                                                        body={c.body}
                                                    />
                                                </div>
                                            </li>
                                        ))}
                                    </Animated>
                                </Section>
                            </div>
                        )}
                    </div>

                    {/* Sidebar actions */}
                    <aside
                        className={cn(
                            'space-y-4 text-sm transition-opacity',
                            loading && 'pointer-events-none opacity-50',
                        )}
                        aria-disabled={loading}
                    >
                        <div>
                            <p className="mb-2 flex items-center gap-1.5 text-sm text-dust">
                                <Tag className="size-3.5" /> Labels
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                                {board.labels.map((l) => (
                                    <button
                                        key={l.id}
                                        aria-label={
                                            l.name ?? `${l.color} label`
                                        }
                                        onClick={() => toggleLabel(l.id)}
                                        aria-pressed={cardLabelIds.includes(
                                            l.id,
                                        )}
                                        className={cn(
                                            'h-7 max-w-full min-w-10 truncate rounded-full px-3 text-xs font-medium ring-offset-2 ring-offset-surface transition-[opacity,box-shadow,transform] duration-200 ease-soft focus-visible:ring-2 focus-visible:ring-bone focus-visible:outline-none active:scale-95',
                                            labelColors[l.color],
                                            cardLabelIds.includes(l.id)
                                                ? 'ring-2 ring-bone'
                                                : 'opacity-45 hover:opacity-90',
                                        )}
                                    >
                                        {l.name}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <p className="mb-2 flex items-center gap-1.5 text-sm text-dust">
                                <Users className="size-3.5" /> Members
                            </p>
                            <div className="space-y-1">
                                {board.members.map((m) => (
                                    <label
                                        key={m.id}
                                        className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2 py-1 hover:bg-tint/5"
                                    >
                                        <Checkbox
                                            checked={cardMemberIds.includes(
                                                m.id,
                                            )}
                                            onCheckedChange={() =>
                                                toggleMember(m.id)
                                            }
                                        />
                                        <UserAvatar
                                            user={m}
                                            className="size-6 text-[10px]"
                                        />
                                        <span className="truncate">
                                            {m.name}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div>
                            <p className="mb-2 flex items-center gap-1.5 text-sm text-dust">
                                <Clock className="size-3.5" /> Due date
                            </p>
                            <DueDatePicker
                                value={card.due_at}
                                onChange={(iso) =>
                                    update(
                                        iso
                                            ? { due_at: iso }
                                            : {
                                                  due_at: null,
                                                  completed: false,
                                              },
                                    )
                                }
                            />
                            {card.due_at && (
                                <div className="mt-2 flex gap-1.5">
                                    <button
                                        onClick={() =>
                                            update({
                                                completed: !card.completed_at,
                                            })
                                        }
                                        aria-pressed={!!card.completed_at}
                                        className={cn(
                                            'h-8 flex-1 rounded-full text-xs font-medium transition-[background-color,color,transform] duration-300 ease-soft focus-visible:ring-2 focus-visible:ring-ember focus-visible:outline-none active:scale-[0.97]',
                                            card.completed_at
                                                ? 'bg-lime text-night'
                                                : 'border border-tint/12 text-bone/90 hover:bg-tint/5',
                                        )}
                                    >
                                        {card.completed_at
                                            ? 'Completed'
                                            : 'Mark complete'}
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="space-y-2 pt-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                className="pill w-full justify-start"
                                onClick={addChecklist}
                            >
                                <CheckSquare className="size-4" /> Add checklist
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="pill relative w-full justify-start overflow-hidden"
                                disabled={!!upload}
                                onClick={() => fileInput.current?.click()}
                            >
                                {upload && (
                                    <span
                                        className="absolute inset-y-0 left-0 bg-ember/25 transition-[width]"
                                        style={{ width: `${upload.percent}%` }}
                                    />
                                )}
                                <Paperclip className="relative size-4" />
                                <span className="relative">
                                    {upload
                                        ? `Uploading… ${upload.percent}%`
                                        : 'Attach file'}
                                </span>
                            </Button>
                            <input
                                ref={fileInput}
                                type="file"
                                multiple
                                hidden
                                onChange={(e) => {
                                    const files = Array.from(
                                        e.target.files ?? [],
                                    );

                                    const tooBig = files.filter(
                                        (f) => f.size > maxUploadBytes,
                                    );

                                    if (tooBig.length) {
                                        toast.error(
                                            `${tooBig.map((f) => f.name).join(', ')}: larger than ${formatBytes(maxUploadBytes)}, the most this server accepts.`,
                                        );
                                    }

                                    const ok = files.filter(
                                        (f) => f.size <= maxUploadBytes,
                                    );

                                    if (ok.length) {
                                        router.post(
                                            `/cards/${card.id}/attachments`,
                                            { files: ok },
                                            {
                                                ...keep,
                                                forceFormData: true,
                                                onStart: () =>
                                                    setUpload({
                                                        count: ok.length,
                                                        percent: 0,
                                                    }),
                                                onProgress: (p) =>
                                                    setUpload({
                                                        count: ok.length,
                                                        percent: Math.round(
                                                            p?.percentage ?? 0,
                                                        ),
                                                    }),
                                                onFinish: () => setUpload(null),
                                                onError: (errors) =>
                                                    toast.error(
                                                        Object.values(
                                                            errors,
                                                        )[0] ??
                                                            'The upload failed.',
                                                    ),
                                            },
                                        );
                                    }

                                    e.target.value = '';
                                }}
                            />
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-10 w-full justify-start rounded-full px-4 text-destructive-foreground hover:bg-destructive/15 hover:text-destructive-foreground"
                                onClick={async () =>
                                    (await confirmAction({
                                        title: 'Delete this card?',
                                        description:
                                            'Its checklists, comments and files are deleted too. This cannot be undone.',
                                        confirmLabel: 'Delete card',
                                        destructive: true,
                                    })) && router.delete(`/cards/${card.id}`)
                                }
                            >
                                <Trash2 className="size-4" /> Delete card
                            </Button>
                        </div>
                    </aside>
                </div>
            </DialogContent>
        </Dialog>
    );
}
