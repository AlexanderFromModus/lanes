import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const TIMES = ['09:00', '12:00', '17:00'];

const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

function withTime(day: Date, time: string): Date {
    const [h, m] = time.split(':').map(Number);
    const d = new Date(day);
    d.setHours(h || 0, m || 0, 0, 0);

    return d;
}

function pad(n: number) {
    return String(n).padStart(2, '0');
}

/**
 * Due date picker: quick presets, a month grid and a time. Replaces the
 * browser's datetime-local control so it matches the rest of the app.
 */
export function DueDatePicker({
    value,
    onChange,
}: {
    value: string | null;
    onChange: (iso: string | null) => void;
}) {
    const initial = value ? new Date(value) : null;
    const [open, setOpen] = useState(false);
    const [day, setDay] = useState<Date | null>(initial);
    const [time, setTime] = useState(
        initial
            ? `${pad(initial.getHours())}:${pad(initial.getMinutes())}`
            : '17:00',
    );
    const [direction, setDirection] = useState<'next' | 'prev' | null>(null);
    const [month, setMonth] = useState(() => {
        const base = initial ?? new Date();

        return new Date(base.getFullYear(), base.getMonth(), 1);
    });

    // Reset to the saved value each time the picker opens.
    useEffect(() => {
        if (open) {
            const d = value ? new Date(value) : null;
            setDay(d);
            setTime(
                d ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : '17:00',
            );
            const base = d ?? new Date();
            setMonth(new Date(base.getFullYear(), base.getMonth(), 1));
        }
    }, [open, value]);

    const today = new Date();
    const cells = useMemo(() => {
        const offset = (month.getDay() + 6) % 7; // Monday first
        const start = new Date(
            month.getFullYear(),
            month.getMonth(),
            1 - offset,
        );

        return Array.from(
            { length: 42 },
            (_, i) =>
                new Date(
                    start.getFullYear(),
                    start.getMonth(),
                    start.getDate() + i,
                ),
        );
    }, [month]);

    const presets = useMemo(() => {
        const t = new Date();
        const tomorrow = new Date(
            t.getFullYear(),
            t.getMonth(),
            t.getDate() + 1,
        );
        const nextMonday = new Date(
            t.getFullYear(),
            t.getMonth(),
            t.getDate() + ((8 - t.getDay()) % 7 || 7),
        );
        const inAWeek = new Date(
            t.getFullYear(),
            t.getMonth(),
            t.getDate() + 7,
        );

        return [
            { label: 'Today', day: t },
            { label: 'Tomorrow', day: tomorrow },
            { label: 'Next Monday', day: nextMonday },
            { label: 'In a week', day: inAWeek },
        ];
    }, []);

    const save = (d: Date | null = day, t: string = time) => {
        onChange(d ? withTime(d, t).toISOString() : null);
        setOpen(false);
    };

    const validTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
    const label = value
        ? new Date(value).toLocaleString(undefined, {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
          })
        : 'Set a due date';

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <button
                    className={cn(
                        'pill w-full justify-start',
                        !value && 'text-dust',
                    )}
                >
                    <CalendarDays className="size-4 shrink-0" />
                    <span className="truncate tabular-nums">{label}</span>
                </button>
            </PopoverTrigger>
            <PopoverContent
                side="left"
                align="center"
                collisionPadding={16}
                className="w-[19rem]"
            >
                <div className="mb-3 grid grid-cols-2 gap-1.5">
                    {presets.map((p) => (
                        <button
                            key={p.label}
                            onClick={() => save(p.day, time)}
                            className="h-7 rounded-full border border-tint/10 text-xs text-bone/90 transition-colors hover:border-tint/25 hover:bg-tint/5 focus-visible:ring-2 focus-visible:ring-ember focus-visible:outline-none"
                        >
                            {p.label}
                        </button>
                    ))}
                </div>

                <div className="mb-2 flex items-center justify-between">
                    <button
                        aria-label="Previous month"
                        onClick={() => {
                            setDirection('prev');
                            setMonth(
                                new Date(
                                    month.getFullYear(),
                                    month.getMonth() - 1,
                                    1,
                                ),
                            );
                        }}
                        className="orb size-8"
                    >
                        <ChevronLeft className="size-4" />
                    </button>
                    <span className="text-sm font-medium">
                        {month.toLocaleDateString(undefined, {
                            month: 'long',
                            year: 'numeric',
                        })}
                    </span>
                    <button
                        aria-label="Next month"
                        onClick={() => {
                            setDirection('next');
                            setMonth(
                                new Date(
                                    month.getFullYear(),
                                    month.getMonth() + 1,
                                    1,
                                ),
                            );
                        }}
                        className="orb size-8"
                    >
                        <ChevronRight className="size-4" />
                    </button>
                </div>

                <div
                    key={month.toISOString()}
                    role="grid"
                    className={cn(
                        'grid grid-cols-7 gap-y-0.5 text-center',
                        direction &&
                            'animate-in duration-200 ease-soft fade-in',
                        direction === 'next' && 'slide-in-from-right-3',
                        direction === 'prev' && 'slide-in-from-left-3',
                    )}
                >
                    {WEEKDAYS.map((w) => (
                        <span key={w} className="pb-1 text-[11px] text-dust">
                            {w}
                        </span>
                    ))}
                    {cells.map((d) => {
                        const inMonth = d.getMonth() === month.getMonth();
                        const selected = day && sameDay(d, day);

                        return (
                            <button
                                key={d.toISOString()}
                                onClick={() => setDay(d)}
                                aria-pressed={!!selected}
                                aria-label={d.toLocaleDateString(undefined, {
                                    dateStyle: 'full',
                                })}
                                className={cn(
                                    'mx-auto flex size-8 items-center justify-center rounded-full text-sm tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-ember focus-visible:outline-none',
                                    !inMonth && 'text-dust/50',
                                    selected
                                        ? 'bg-ember text-night'
                                        : 'hover:bg-tint/8',
                                    !selected &&
                                        sameDay(d, today) &&
                                        'ring-1 ring-tint/30',
                                )}
                            >
                                {d.getDate()}
                            </button>
                        );
                    })}
                </div>

                <div className="mt-3 flex items-center gap-1.5 border-t border-tint/8 pt-3">
                    {TIMES.map((t) => (
                        <button
                            key={t}
                            onClick={() => setTime(t)}
                            className={cn(
                                'h-8 rounded-full px-2.5 text-xs tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-ember focus-visible:outline-none',
                                time === t
                                    ? 'bg-bone text-paper'
                                    : 'border border-tint/10 hover:bg-tint/5',
                            )}
                        >
                            {t}
                        </button>
                    ))}
                    <input
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        aria-label="Time (HH:MM)"
                        inputMode="numeric"
                        maxLength={5}
                        className={cn(
                            'h-8 w-full min-w-0 rounded-full border bg-transparent px-3 text-center text-xs tabular-nums outline-none focus:ring-2 focus:ring-ember',
                            validTime ? 'border-tint/10' : 'border-[#e5484d]',
                        )}
                    />
                </div>

                <div className="mt-3 flex gap-2">
                    {value && (
                        <Button
                            variant="outline"
                            size="sm"
                            className="text-dust"
                            onClick={() => save(null)}
                        >
                            Remove
                        </Button>
                    )}
                    <Button
                        size="sm"
                        className="ml-auto"
                        disabled={!day || !validTime}
                        onClick={() => save()}
                    >
                        Save date
                    </Button>
                </div>
            </PopoverContent>
        </Popover>
    );
}
