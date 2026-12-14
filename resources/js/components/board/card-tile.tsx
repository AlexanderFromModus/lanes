import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
    AlignLeft,
    CheckSquare,
    Clock,
    MessageSquare,
    Paperclip,
} from 'lucide-react';
import { Hint } from '@/components/hint';
import { UserAvatar } from '@/components/user-avatar';
import { dueState, formatDue, labelColors } from '@/lib/board';
import { cn } from '@/lib/utils';
import type { CardSummary, Label, Member } from '@/types';

type Props = {
    card: CardSummary;
    labels: Label[];
    members: Member[];
    onOpen?: () => void;
    overlay?: boolean;
    dimmed?: boolean;
};

export function CardTileContent({
    card,
    labels,
    members,
}: Omit<Props, 'onOpen' | 'overlay' | 'dimmed'>) {
    const cardLabels = labels.filter((l) => card.label_ids.includes(l.id));
    const cardMembers = members.filter((m) => card.member_ids.includes(m.id));
    const due = dueState(card.due_at, card.completed_at);
    const checklistDone =
        card.checklist_items_count > 0 &&
        card.checklist_items_done_count === card.checklist_items_count;

    return (
        <>
            {cardLabels.length > 0 && (
                <div className="mb-1.5 flex flex-wrap gap-1">
                    {cardLabels.slice(0, 4).map((label) => (
                        <span
                            key={label.id}
                            className={cn(
                                'h-1.5 w-9 rounded-full',
                                label.name &&
                                    'h-auto w-auto max-w-32 truncate px-2 py-1 text-[11px] leading-none font-medium',
                                labelColors[label.color],
                            )}
                        >
                            {label.name}
                        </span>
                    ))}
                    {cardLabels.length > 4 && (
                        <span className="rounded-full bg-tint/8 px-2 py-1 text-[11px] leading-none text-dust">
                            +{cardLabels.length - 4}
                        </span>
                    )}
                </div>
            )}

            <p
                className={cn(
                    'line-clamp-4 text-[15px] leading-snug [overflow-wrap:anywhere] decoration-dust/70 transition-[color,text-decoration-color] duration-300 ease-soft',
                    card.completed_at
                        ? 'text-dust line-through'
                        : 'decoration-transparent',
                )}
            >
                {card.title}
            </p>

            {(due ||
                card.has_description ||
                card.comments_count > 0 ||
                card.attachments_count > 0 ||
                card.checklist_items_count > 0 ||
                cardMembers.length > 0) && (
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-dust">
                    {due && card.due_at && (
                        <span
                            className={cn(
                                'inline-flex h-6 items-center gap-1 rounded-full px-2 tabular-nums transition-colors duration-300 ease-soft',
                                due === 'done' && 'bg-lime text-night',
                                due === 'overdue' && 'bg-ember text-night',
                                due === 'soon' && 'bg-amber text-night',
                                due === 'later' &&
                                    'border border-tint/12 text-bone/80',
                            )}
                        >
                            <Clock className="size-3" />
                            {formatDue(card.due_at)}
                        </span>
                    )}
                    {card.has_description && <AlignLeft className="size-3.5" />}
                    {card.comments_count > 0 && (
                        <span className="inline-flex items-center gap-1">
                            <MessageSquare className="size-3.5" />{' '}
                            {card.comments_count}
                        </span>
                    )}
                    {card.attachments_count > 0 && (
                        <span className="inline-flex items-center gap-1">
                            <Paperclip className="size-3.5" />{' '}
                            {card.attachments_count}
                        </span>
                    )}
                    {card.checklist_items_count > 0 && (
                        <span
                            className={cn(
                                'inline-flex h-6 items-center gap-1 rounded-full tabular-nums',
                                checklistDone && 'bg-lime px-2 text-night',
                            )}
                        >
                            <CheckSquare className="size-3.5" />{' '}
                            {card.checklist_items_done_count}/
                            {card.checklist_items_count}
                        </span>
                    )}
                    {cardMembers.length > 0 && (
                        <span className="ml-auto flex -space-x-1">
                            {cardMembers.map((m) => (
                                <Hint key={m.id} label={m.name}>
                                    <UserAvatar
                                        user={m}
                                        className="size-6 text-[10px] ring-2 ring-surface"
                                    />
                                </Hint>
                            ))}
                        </span>
                    )}
                </div>
            )}
        </>
    );
}

export function CardTile({ card, labels, members, onOpen, dimmed }: Props) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id: `c${card.id}`,
        data: { type: 'card', listId: card.list_id },
        disabled: card.id < 0,
    });

    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            {...attributes}
            {...listeners}
            onClick={card.id < 0 ? undefined : onOpen}
            onKeyDown={(e) => {
                if (e.key === 'Enter') {
                    onOpen?.();
                }
            }}
            className={cn(
                'cursor-pointer rounded-[18px] border border-tint/6 bg-tint/[0.045] p-3.5 transition-[background-color,opacity,box-shadow] duration-200 ease-soft hover:bg-tint/[0.08] focus-visible:ring-2 focus-visible:ring-ember focus-visible:outline-none',
                isDragging && 'opacity-30',
                dimmed && 'opacity-25',
            )}
        >
            <CardTileContent card={card} labels={labels} members={members} />
        </div>
    );
}
