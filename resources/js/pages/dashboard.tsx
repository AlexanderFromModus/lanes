import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Hint } from '@/components/hint';
import { Animated, useListMotion } from '@/components/motion';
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
import {
    boardColors,
    boardTiles,
    dueState,
    formatDue,
    timeAgo,
} from '@/lib/board';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';

type BoardTile = {
    id: number;
    name: string;
    color: string;
    open_cards: number;
    updated_at: string | null;
    lists: { name: string; open_cards: number }[];
};

type CardRow = {
    id: number;
    title: string;
    due_at: string | null;
    completed_at: string | null;
    list: string;
    board: { id: number; name: string; color: string };
};

type Props = {
    boards: BoardTile[];
    stats: {
        assigned: number;
        overdue: number;
        due_this_week: number;
        done_this_week: number;
    };
    upcoming: CardRow[];
    search: string;
    results: CardRow[] | null;
    colors: string[];
};

function greeting(): string {
    const hour = new Date().getHours();

    if (hour < 5) {
        return 'Still up';
    }

    if (hour < 12) {
        return 'Morning';
    }

    return hour < 18 ? 'Afternoon' : 'Evening';
}

function DueChip({
    dueAt,
    completedAt,
}: {
    dueAt: string | null;
    completedAt: string | null;
}) {
    const state = dueState(dueAt, completedAt);

    if (!dueAt) {
        return null;
    }

    return (
        <span
            className={cn(
                'inline-flex h-7 w-16 shrink-0 items-center justify-center rounded-full text-xs tabular-nums',
                state === 'overdue' && 'bg-ember text-night',
                state === 'soon' && 'bg-amber text-night',
                state === 'done' && 'bg-lime text-night',
                state === 'later' && 'border border-tint/12 text-bone/80',
            )}
        >
            {formatDue(dueAt)}
        </span>
    );
}

function CardRows({ rows, empty }: { rows: CardRow[]; empty: string }) {
    if (rows.length === 0) {
        return <p className="py-6 text-sm text-dust">{empty}</p>;
    }

    return (
        <Animated as="ul" className="divide-y divide-tint/6">
            {rows.map((row) => (
                <li key={row.id}>
                    <Link
                        href={`/boards/${row.board.id}/cards/${row.id}`}
                        viewTransition
                        className="flex items-center gap-4 rounded-xl px-2 py-3 transition-colors hover:bg-tint/5 focus-visible:ring-2 focus-visible:ring-ember focus-visible:outline-none"
                    >
                        <DueChip
                            dueAt={row.due_at}
                            completedAt={row.completed_at}
                        />
                        <span
                            className={cn(
                                'min-w-0 flex-1 truncate',
                                row.completed_at && 'text-dust line-through',
                            )}
                        >
                            {row.title}
                        </span>
                        <span className="hidden max-w-[45%] min-w-0 shrink-0 items-center gap-2 text-sm text-dust sm:flex">
                            <span
                                className={cn(
                                    'size-2 shrink-0 rounded-full',
                                    boardColors[row.board.color],
                                )}
                            />
                            <span className="truncate">{row.board.name}</span>
                            <span className="shrink-0 text-dust/60">/</span>
                            <span className="max-w-[40%] shrink-0 truncate">
                                {row.list}
                            </span>
                        </span>
                    </Link>
                </li>
            ))}
        </Animated>
    );
}

export default function Dashboard({
    boards,
    stats,
    upcoming,
    search,
    results,
    colors,
}: Props) {
    const { props, url } = usePage();
    const { auth } = props;
    const [query, setQuery] = useState(search);
    const [creating, setCreating] = useState(url.includes('new=1'));
    const form = useForm({ name: '', color: 'orange' });
    const first = useRef(true);
    const searchRef = useRef<HTMLInputElement>(null);
    const pageRef = useListMotion<HTMLDivElement>(260);

    // "/" jumps to search from anywhere on the page.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement;

            if (
                e.key === '/' &&
                !['INPUT', 'TEXTAREA'].includes(target.tagName) &&
                !target.isContentEditable
            ) {
                e.preventDefault();
                searchRef.current?.focus();
            }
        };

        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, []);

    // Search as you type, without reloading the boards.
    useEffect(() => {
        if (first.current) {
            first.current = false;

            return;
        }

        const timer = setTimeout(() => {
            router.get('/dashboard', query ? { q: query } : {}, {
                only: ['results', 'search'],
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        }, 250);

        return () => clearTimeout(timer);
    }, [query]);

    // The "+" in the top bar links here with ?new=1.
    useEffect(() => {
        if (url.includes('new=1')) {
            setCreating(true);
        }
    }, [url]);

    const create = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/boards', { onSuccess: () => setCreating(false) });
    };

    const firstName = auth.user.name.split(' ')[0];
    const maxPerList = Math.max(
        1,
        ...boards.flatMap((b) => b.lists.map((l) => l.open_cards)),
    );

    return (
        <>
            <Head title="Boards" />

            <div
                ref={pageRef}
                className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 pt-6 pb-10 sm:px-6 sm:pt-2"
            >
                {/* Hero: the greeting and one big search field. */}
                <section className="mx-auto w-full max-w-3xl text-center">
                    <p
                        className="text-2xl font-medium break-words sm:text-[28px]"
                        suppressHydrationWarning
                    >
                        {greeting()}, {firstName}
                    </p>
                    <label className="mt-2 block">
                        <span className="sr-only">Search cards</span>
                        <input
                            ref={searchRef}
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onKeyDown={(e) =>
                                e.key === 'Escape' &&
                                (setQuery(''), e.currentTarget.blur())
                            }
                            aria-keyshortcuts="/"
                            placeholder="Search your cards"
                            className="w-full bg-transparent text-center text-4xl font-light tracking-tight text-bone caret-ember outline-none placeholder:text-bone/45 sm:text-6xl"
                        />
                    </label>
                </section>

                {results !== null && (
                    <section className="glass mx-auto w-full max-w-3xl rounded-[28px] px-5 py-4">
                        <div className="flex items-baseline justify-between">
                            <h2 className="text-lg font-medium">Results</h2>
                            <span className="text-sm text-dust">
                                {results.length === 20
                                    ? 'First 20'
                                    : `${results.length} found`}
                            </span>
                        </div>
                        <CardRows
                            rows={results}
                            empty={`No cards match "${search}".`}
                        />
                    </section>
                )}

                {/* Boards */}
                <section className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-medium">Boards</h2>
                        <button
                            className="pill"
                            onClick={() => setCreating(true)}
                        >
                            <Plus className="size-4" /> New board
                        </button>
                    </div>

                    <div className="grid gap-4 *:min-w-0 sm:grid-cols-2 xl:grid-cols-3">
                        {boards.map((board) => (
                            <Link
                                key={board.id}
                                href={`/boards/${board.id}`}
                                prefetch
                                viewTransition
                                className="glass group flex flex-col gap-6 rounded-[28px] p-5 transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ember focus-visible:outline-none"
                            >
                                <div className="flex items-start gap-4">
                                    <span
                                        style={{
                                            viewTransitionName: `board-icon-${board.id}`,
                                        }}
                                        className={cn(
                                            'flex size-14 shrink-0 items-center justify-center rounded-[18px] bg-gradient-to-br text-xl font-semibold text-white shadow-inner',
                                            boardTiles[board.color] ??
                                                boardTiles.slate,
                                        )}
                                    >
                                        {board.name[0]?.toUpperCase()}
                                    </span>
                                    <span className="mt-2.5 min-w-0 flex-1 truncate text-xl">
                                        <span
                                            style={{
                                                viewTransitionName: `board-name-${board.id}`,
                                            }}
                                        >
                                            {board.name}
                                        </span>
                                    </span>
                                    <span
                                        className="mt-1 shrink-0 text-sm text-dust"
                                        suppressHydrationWarning
                                    >
                                        {timeAgo(board.updated_at)}
                                    </span>
                                </div>

                                <div className="flex items-end justify-between gap-4">
                                    <div>
                                        <p className="figure text-5xl leading-none">
                                            {board.open_cards}
                                        </p>
                                        <p className="mt-2 text-sm text-dust">
                                            open{' '}
                                            {board.open_cards === 1
                                                ? 'card'
                                                : 'cards'}
                                        </p>
                                    </div>

                                    {/* One bar per list: how the open work is spread. */}
                                    <div
                                        className="flex items-end gap-1.5"
                                        role="img"
                                        aria-label={board.lists
                                            .map(
                                                (l) =>
                                                    `${l.name}: ${l.open_cards}`,
                                            )
                                            .join(', ')}
                                    >
                                        {board.lists
                                            .slice(0, 7)
                                            .map((list, i) => (
                                                <Hint
                                                    key={i}
                                                    label={`${list.name}: ${list.open_cards} open`}
                                                >
                                                    <div className="relative h-[4.5rem] w-5 overflow-hidden rounded-md bg-tint/7">
                                                        <div
                                                            className="absolute inset-x-0 bottom-0 rounded-md bg-ember"
                                                            style={{
                                                                height: `${list.open_cards ? Math.max(14, (list.open_cards / maxPerList) * 100) : 0}%`,
                                                            }}
                                                        />
                                                    </div>
                                                </Hint>
                                            ))}
                                    </div>
                                </div>
                            </Link>
                        ))}

                        {boards.length === 0 && (
                            <button
                                onClick={() => setCreating(true)}
                                className="flex min-h-48 flex-col items-center justify-center gap-2 rounded-[28px] border border-dashed border-tint/15 text-dust transition-colors hover:border-tint/30 hover:text-bone"
                            >
                                <Plus className="size-6" />
                                Create your first board
                            </button>
                        )}
                    </div>
                </section>

                {/* Your week */}
                <section className="grid gap-4 *:min-w-0 lg:grid-cols-[2fr_1fr]">
                    <div className="glass rounded-[28px] px-5 py-5">
                        <div className="flex items-baseline justify-between">
                            <h2 className="text-lg font-medium">Up next</h2>
                            <span className="text-sm text-dust">
                                Due in the next 2 weeks
                            </span>
                        </div>
                        <CardRows
                            rows={upcoming}
                            empty="Nothing due in the next two weeks."
                        />
                    </div>

                    <div className="glass flex flex-col rounded-[28px] px-5 py-5">
                        <h2 className="text-lg font-medium">This week</h2>
                        <div className="py-6 text-center">
                            <p
                                className={cn(
                                    'figure text-6xl',
                                    stats.overdue > 0
                                        ? 'text-ember'
                                        : 'text-bone',
                                )}
                            >
                                {stats.overdue}
                            </p>
                            <p className="mt-1 font-medium">
                                {stats.overdue === 0
                                    ? 'Nothing overdue'
                                    : 'Overdue'}
                            </p>
                            <p className="text-sm text-dust">
                                {stats.overdue === 0
                                    ? 'You are on schedule'
                                    : `Across your ${boards.length === 1 ? 'board' : 'boards'}`}
                            </p>
                        </div>
                        <dl className="mt-auto grid grid-cols-3 gap-2 text-sm">
                            <div>
                                <dt className="text-dust">Due soon</dt>
                                <dd className="figure text-2xl">
                                    {stats.due_this_week}
                                </dd>
                            </div>
                            <div className="text-center">
                                <dt className="text-dust">Done</dt>
                                <dd className="figure text-2xl">
                                    {stats.done_this_week}
                                </dd>
                            </div>
                            <div className="text-right">
                                <dt className="text-dust">Assigned</dt>
                                <dd className="figure text-2xl">
                                    {stats.assigned}
                                </dd>
                            </div>
                        </dl>
                    </div>
                </section>
            </div>

            <Dialog open={creating} onOpenChange={setCreating}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>New board</DialogTitle>
                        <DialogDescription>
                            It starts with To do, Doing and Done.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={create} className="space-y-5">
                        <div>
                            <Input
                                autoFocus
                                placeholder="Board name"
                                value={form.data.name}
                                onChange={(e) =>
                                    form.setData('name', e.target.value)
                                }
                            />
                            <InputError
                                message={form.errors.name}
                                className="mt-2"
                            />
                        </div>
                        <div
                            className="flex flex-wrap gap-2"
                            role="radiogroup"
                            aria-label="Colour"
                        >
                            {colors.map((color) => (
                                <button
                                    key={color}
                                    type="button"
                                    role="radio"
                                    aria-checked={form.data.color === color}
                                    aria-label={color}
                                    onClick={() => form.setData('color', color)}
                                    className={cn(
                                        'size-10 rounded-[12px] bg-gradient-to-br ring-offset-2 ring-offset-popover transition',
                                        boardTiles[color],
                                        form.data.color === color &&
                                            'ring-2 ring-bone',
                                    )}
                                />
                            ))}
                        </div>
                        <Button
                            type="submit"
                            size="lg"
                            disabled={form.processing || !form.data.name.trim()}
                            className="w-full"
                        >
                            Create board
                        </Button>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Boards', href: dashboard() }],
};
