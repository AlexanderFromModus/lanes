import { Link } from '@inertiajs/react';
import { Ambience } from '@/components/ambience';
import { AuthScene } from '@/components/auth-scene';
import { LanesMark } from '@/components/lanes-mark';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="grain relative min-h-svh text-bone">
            <Ambience color="orange" />

            <div className="relative z-10 grid min-h-svh lg:grid-cols-[1.15fr_1fr]">
                {/* The room: a board, lit and out of reach. */}
                <aside className="relative hidden lg:block">
                    <AuthScene />
                    <p className="absolute bottom-10 left-10 max-w-xs text-lg leading-snug text-bone/80">
                        Boards for you and the few people you work with.
                    </p>
                </aside>

                <main className="flex flex-col px-6 py-6 sm:px-10">
                    <Link
                        href={home()}
                        className="flex w-fit items-center gap-3 rounded-full focus-visible:ring-2 focus-visible:ring-ember focus-visible:outline-none lg:hidden"
                    >
                        <LanesMark />
                        <span className="text-[17px] font-medium">Lanes</span>
                    </Link>

                    <div className="m-auto w-full max-w-sm py-12">
                        <Link
                            href={home()}
                            aria-label="Lanes"
                            className="mb-10 hidden w-fit rounded-full focus-visible:ring-2 focus-visible:ring-ember focus-visible:outline-none lg:block"
                        >
                            <LanesMark className="size-14" />
                        </Link>
                        <h1 className="figure text-5xl leading-tight">
                            {title}
                        </h1>
                        {description && (
                            <p className="mt-3 text-dust">{description}</p>
                        )}
                        <div className="mt-10">{children}</div>
                    </div>
                </main>
            </div>
        </div>
    );
}
