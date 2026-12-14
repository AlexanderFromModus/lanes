import { useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

type Request = {
    title: string;
    description?: string;
    confirmLabel?: string;
    destructive?: boolean;
    resolve: (ok: boolean) => void;
};

// A tiny store so any component can `await confirmAction(...)` without prop drilling.
let current: Request | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function confirmAction(
    options: Omit<Request, 'resolve'>,
): Promise<boolean> {
    current?.resolve(false);

    return new Promise((resolve) => {
        current = { ...options, resolve };
        emit();
    });
}

function settle(ok: boolean) {
    current?.resolve(ok);
    current = null;
    emit();
}

export function ConfirmHost() {
    const request = useSyncExternalStore(
        (listener) => {
            listeners.add(listener);

            return () => listeners.delete(listener);
        },
        () => current,
        () => null,
    );

    return (
        <Dialog
            open={request !== null}
            onOpenChange={(open) => !open && settle(false)}
        >
            <DialogContent
                className="sm:max-w-sm"
                onOpenAutoFocus={(e) => e.preventDefault()}
            >
                <DialogHeader>
                    <DialogTitle className="[overflow-wrap:anywhere]">
                        {request?.title}
                    </DialogTitle>
                    {request?.description && (
                        <DialogDescription className="[overflow-wrap:anywhere] text-dust">
                            {request.description}
                        </DialogDescription>
                    )}
                </DialogHeader>
                <DialogFooter className="gap-2 pt-2">
                    <Button variant="outline" onClick={() => settle(false)}>
                        Cancel
                    </Button>
                    <Button
                        autoFocus
                        className={
                            request?.destructive
                                ? 'bg-[#e5484d] text-white hover:bg-[#ef5b60]'
                                : undefined
                        }
                        onClick={() => settle(true)}
                    >
                        {request?.confirmLabel ?? 'Confirm'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
