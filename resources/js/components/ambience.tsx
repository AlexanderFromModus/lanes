import { cn } from '@/lib/utils';

// The room's light. Each board tints it; the overview uses a warm lamp.
const glow: Record<string, string> = {
    slate: '#6f7c8a',
    blue: '#3b6fd8',
    green: '#2f9e6a',
    orange: '#ff6a2b',
    red: '#e0453f',
    purple: '#8b5cf6',
    pink: '#e65aa8',
    teal: '#1fa3a3',
    lamp: '#b8742a',
};

export function Ambience({ color = 'lamp' }: { color?: string }) {
    const hue = glow[color] ?? glow.lamp;

    return (
        <div
            aria-hidden
            className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-paper"
        >
            {/* Key light from above, like a lamp over a table. */}
            <div
                className="ambient-glow absolute -top-[30vh] left-1/2 h-[90vh] w-[110vw] -translate-x-1/2 rounded-full blur-[120px]"
                style={
                    {
                        '--glow': hue,
                        opacity: 'var(--glow-opacity)',
                    } as React.CSSProperties
                }
            />
            {/* Warm fill low on the left, the olive cast of the room. */}
            <div
                className="absolute -bottom-[25vh] -left-[15vw] h-[70vh] w-[60vw] rounded-full blur-[140px]"
                style={{
                    background:
                        'radial-gradient(closest-side, var(--fill-light), transparent)',
                    opacity: 'var(--fill-opacity)',
                }}
            />
            <div
                className={cn('absolute inset-0')}
                style={{
                    background:
                        'radial-gradient(ellipse at 50% 30%, transparent 40%, var(--vignette) 100%)',
                }}
            />
        </div>
    );
}
