import { cn } from '@/lib/utils';

// Three lanes of different lengths in an ember disc.
export function LanesMark({ className }: { className?: string }) {
    return (
        <span
            className={cn(
                'flex size-12 shrink-0 items-center justify-center rounded-full bg-ember shadow-[0_8px_24px_-6px_rgb(255_106_43/0.6)]',
                className,
            )}
        >
            <svg viewBox="0 0 24 24" className="size-7" aria-hidden>
                <rect x="4" y="5" width="4" height="14" rx="2" fill="white" />
                <rect x="10" y="5" width="4" height="9" rx="2" fill="white" />
                <rect
                    x="16"
                    y="5"
                    width="4"
                    height="11.5"
                    rx="2"
                    fill="white"
                />
            </svg>
        </span>
    );
}
