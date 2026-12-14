import { labelColors } from '@/lib/board';
import { cn } from '@/lib/utils';

// A still life of a board: the app's own glass lists, tilted into the room.
// Purely decorative, so it is hidden from assistive tech.
const lanes = [
    {
        name: 'Ideas',
        cards: [
            {
                title: 'Sketch the onboarding flow',
                labels: ['purple'],
                due: null,
            },
            { title: 'Ask the team about weekly demos', labels: [], due: null },
            {
                title: 'Dark room photo for the launch post',
                labels: ['blue', 'pink'],
                due: null,
            },
        ],
    },
    {
        name: 'Doing',
        cards: [
            {
                title: 'Move the shop to the new server',
                labels: ['orange'],
                due: 'soon',
            },
            {
                title: 'Checkout copy, second pass',
                labels: ['green'],
                due: null,
            },
        ],
    },
    {
        name: 'Done',
        cards: [
            { title: 'Pick a name', labels: ['yellow'], due: 'done' },
            { title: 'Order business cards', labels: [], due: 'done' },
            { title: 'Logo in three sizes', labels: ['purple'], due: 'done' },
        ],
    },
];

export function AuthScene() {
    return (
        <div
            aria-hidden
            className="pointer-events-none absolute inset-0 overflow-hidden [mask-image:radial-gradient(ellipse_62%_60%_at_42%_38%,black_35%,transparent_80%)]"
        >
            <div className="absolute top-[14%] left-[7%] flex origin-top-left [transform:perspective(1800px)_rotateX(24deg)_rotateZ(-9deg)_scale(0.88)] gap-4 [transform-style:preserve-3d]">
                {lanes.map((lane) => (
                    <div
                        key={lane.name}
                        className="glass flex w-60 shrink-0 flex-col gap-2.5 rounded-[28px] p-3"
                    >
                        <div className="flex items-center justify-between px-2 pt-1">
                            <span className="text-lg text-bone">
                                {lane.name}
                            </span>
                            <span className="figure text-2xl text-dust">
                                {lane.cards.length}
                            </span>
                        </div>
                        {lane.cards.map((card) => (
                            <div
                                key={card.title}
                                className="rounded-[18px] border border-tint/6 bg-tint/[0.045] p-3.5"
                            >
                                {card.labels.length > 0 && (
                                    <div className="mb-2 flex gap-1">
                                        {card.labels.map((l) => (
                                            <span
                                                key={l}
                                                className={cn(
                                                    'h-1.5 w-9 rounded-full',
                                                    labelColors[l],
                                                )}
                                            />
                                        ))}
                                    </div>
                                )}
                                <p
                                    className={cn(
                                        'text-[15px] leading-snug text-bone',
                                        card.due === 'done' &&
                                            'text-dust line-through',
                                    )}
                                >
                                    {card.title}
                                </p>
                                {card.due && (
                                    <span
                                        className={cn(
                                            'mt-2.5 inline-block h-6 rounded-full px-2.5 text-xs leading-6',
                                            card.due === 'soon'
                                                ? 'bg-amber text-night'
                                                : 'bg-lime text-night',
                                        )}
                                    >
                                        {card.due === 'soon' ? 'Fri' : 'Done'}
                                    </span>
                                )}
                            </div>
                        ))}
                        <div className="h-10" />
                    </div>
                ))}
            </div>
        </div>
    );
}
