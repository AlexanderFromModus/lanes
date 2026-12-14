import { useAutoAnimate } from '@formkit/auto-animate/react';
import { useEffect, useSyncExternalStore } from 'react';
import type { RefCallback } from 'react';

/*
 * Motion for lists: items that are added, removed or reordered animate into
 * place (AutoAnimate). Initial content never animates, only changes do, and
 * it honours "reduce motion" in the system settings.
 */

export const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

// While a card or list is being dragged, dnd-kit owns the movement.
let dragging = false;
const listeners = new Set<() => void>();

export function setDragging(value: boolean): void {
    dragging = value;
    listeners.forEach((l) => l());
}

function useDragging(): boolean {
    return useSyncExternalStore(
        (l) => {
            listeners.add(l);

            return () => listeners.delete(l);
        },
        () => dragging,
        () => false,
    );
}

export function useListMotion<T extends Element>(
    duration = 220,
): RefCallback<T> {
    const [ref, enable] = useAutoAnimate<T>({ duration, easing: EASE });
    const isDragging = useDragging();

    useEffect(() => enable(!isDragging), [enable, isDragging]);

    return ref;
}

/*
 * Optimistic items first show with a temporary (negative) id and then get
 * their real id from the server. Keying them by id would remount them and
 * play their entrance twice; stableKey keeps the same React key across the
 * swap by matching the real item to the temporary one it replaces.
 */
const pendingByText = new Map<string, string>();
const keyById = new Map<string, string>();

export function stableKey(
    kind: string,
    scope: number | string,
    text: string,
    id: number,
): string {
    const idKey = `${kind}#${id}`;
    const known = keyById.get(idKey);

    if (known) {
        return known;
    }

    const textKey = `${kind}:${scope}:${text}`;

    if (id < 0) {
        const key = `${kind}-t${id}`;
        pendingByText.set(textKey, key);
        keyById.set(idKey, key);

        return key;
    }

    const pending = pendingByText.get(textKey);

    if (pending) {
        pendingByText.delete(textKey);
        keyById.set(idKey, pending);

        return pending;
    }

    return `${kind}-${id}`;
}

type AnimatedProps = {
    as?: 'div' | 'ul' | 'span';
    className?: string;
    children?: React.ReactNode;
    role?: string;
    'aria-label'?: string;
};

/** A list container whose children animate in, out and into new positions. */
export function Animated({
    as: Tag = 'div',
    className,
    children,
    ...rest
}: AnimatedProps) {
    const ref = useListMotion<HTMLElement>();

    return (
        <Tag ref={ref as never} className={className} {...rest}>
            {children}
        </Tag>
    );
}
