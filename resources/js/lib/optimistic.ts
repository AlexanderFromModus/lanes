import { router } from '@inertiajs/react';
import type { RequestPayload, VisitOptions } from '@inertiajs/core';
import { toast } from 'sonner';
import type { Board, CardDetail, CardSummary } from '@/types';

/**
 * Board page props as optimistic callbacks see them.
 */
export type BoardProps = { board: Board; card: CardDetail | null };

type Method = 'post' | 'put' | 'patch' | 'delete';

/**
 * Send a change to the server while the screen already shows the result.
 *
 * `optimistic` returns the props as they will look once the server agrees.
 * Inertia applies that immediately, replaces it with the real server state
 * when the response arrives, and rolls it back if the request fails.
 * `async` keeps quick successive edits from cancelling each other.
 */
export function mutate(
    method: Method,
    url: string,
    data: RequestPayload = {},
    optimistic?: (props: BoardProps) => Partial<BoardProps>,
    options: Partial<VisitOptions> = {},
): void {
    router.visit(url, {
        method,
        data,
        preserveScroll: true,
        preserveState: true,
        async: true,
        only: ['board', 'card'],
        optimistic: optimistic
            ? (props) => optimistic(props as unknown as BoardProps) as never
            : undefined,
        onError: () =>
            toast.error(
                'That change did not save. The board shows what is stored.',
            ),
        onHttpException: (response) => {
            if (response.status === 419) {
                toast.error(
                    'Your session expired, so that change did not save. Reload the page to log in again.',
                );
            } else if (response.status === 403) {
                toast.error('You no longer have access to do that.');
            } else if (response.status === 404) {
                toast.error(
                    'That no longer exists. Someone else may have deleted it.',
                );
            } else {
                toast.error(
                    'That change did not save. The board shows what is stored.',
                );
            }

            return false;
        },
        onNetworkError: () => {
            toast.error('No connection. The change was not saved.');

            return false;
        },
        ...options,
    } as VisitOptions);
}

/** Change one card's badges on the board. */
export function patchSummary(
    board: Board,
    cardId: number,
    change: (card: CardSummary) => Partial<CardSummary>,
): Board {
    return {
        ...board,
        lists: board.lists.map((list) => ({
            ...list,
            cards: list.cards.map((card) =>
                card.id === cardId ? { ...card, ...change(card) } : card,
            ),
        })),
    };
}

/** Change the open card and its badges on the board together. */
export function patchCard(
    props: BoardProps,
    cardId: number,
    detail: (card: CardDetail) => Partial<CardDetail>,
    summary?: (card: CardSummary) => Partial<CardSummary>,
): Partial<BoardProps> {
    return {
        card:
            props.card && props.card.id === cardId
                ? { ...props.card, ...detail(props.card) }
                : props.card,
        board: summary
            ? patchSummary(props.board, cardId, summary)
            : props.board,
    };
}

/** Temporary ids for things that exist on screen before the server numbers them. */
let tempId = -1;
export const nextTempId = () => tempId--;
