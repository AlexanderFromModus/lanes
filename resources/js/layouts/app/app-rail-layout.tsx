import { Link, router, usePage } from '@inertiajs/react';
import { LayoutGrid, LogOut, Plus, Settings } from 'lucide-react';
import type { ReactNode } from 'react';
import { Ambience } from '@/components/ambience';
import { LanesMark } from '@/components/lanes-mark';
import { UserAvatar } from '@/components/user-avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn } from '@/lib/utils';
import { dashboard, logout } from '@/routes';
import { edit as editProfile } from '@/routes/profile';
import type { BreadcrumbItem } from '@/types';

const rail = [
    {
        title: 'Boards',
        href: '/dashboard',
        match: ['/dashboard', '/boards'],
        icon: LayoutGrid,
    },
    {
        title: 'Settings',
        href: '/settings/profile',
        match: ['/settings'],
        icon: Settings,
    },
];

export default function AppRailLayout({
    children,
    breadcrumbs = [],
}: {
    children: ReactNode;
    breadcrumbs?: BreadcrumbItem[];
}) {
    const page = usePage<{ board?: { color: string } }>();
    const { auth } = page.props;
    const { currentUrl } = useCurrentUrl();
    const section = breadcrumbs.at(-1)?.title ?? 'Boards';

    return (
        <div className="grain relative h-svh overflow-hidden text-bone">
            <Ambience color={page.props.board?.color} />

            <div className="relative z-10 flex h-full flex-col">
                <header className="flex items-center justify-between gap-4 px-4 pt-4 sm:px-6 sm:pt-6">
                    <Link
                        href={dashboard()}
                        viewTransition
                        className="flex shrink-0 items-center gap-3 rounded-full focus-visible:ring-2 focus-visible:ring-ember focus-visible:outline-none"
                    >
                        <LanesMark />
                        <span className="leading-tight">
                            <span className="block text-[17px] font-medium">
                                Lanes
                            </span>
                            <span className="block text-[13px] text-dust">
                                {section}
                            </span>
                        </span>
                    </Link>

                    <div className="flex min-w-0 items-center gap-3">
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Link
                                    href="/dashboard?new=1"
                                    className="orb size-12"
                                    aria-label="New board"
                                >
                                    <Plus className="size-5" />
                                </Link>
                            </TooltipTrigger>
                            <TooltipContent>New board</TooltipContent>
                        </Tooltip>

                        <DropdownMenu>
                            <DropdownMenuTrigger className="flex min-w-0 items-center gap-3 rounded-full pr-1 text-left focus-visible:ring-2 focus-visible:ring-ember focus-visible:outline-none">
                                <UserAvatar
                                    user={auth.user}
                                    className="size-12 text-sm"
                                />
                                <span className="hidden max-w-52 min-w-0 leading-tight sm:block">
                                    <span className="block truncate text-[15px] font-medium">
                                        {auth.user.name}
                                    </span>
                                    <span className="block truncate text-[13px] text-dust">
                                        {auth.user.email}
                                    </span>
                                </span>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                                align="end"
                                sideOffset={10}
                                className="w-60"
                            >
                                {/* On mobile the top bar shows only the avatar, so say who is logged in here. */}
                                <div className="flex items-center gap-3 px-3 py-2.5 sm:hidden">
                                    <UserAvatar
                                        user={auth.user}
                                        className="size-10 text-sm"
                                    />
                                    <span className="min-w-0 leading-tight">
                                        <span className="block truncate font-medium">
                                            {auth.user.name}
                                        </span>
                                        <span className="block truncate text-sm text-dust">
                                            {auth.user.email}
                                        </span>
                                    </span>
                                </div>
                                <DropdownMenuSeparator className="sm:hidden" />
                                <DropdownMenuItem asChild className="sm:hidden">
                                    <Link href={dashboard()}>
                                        <LayoutGrid /> Boards
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                    <Link href={editProfile()}>
                                        <Settings /> Account settings
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    onSelect={() => {
                                        router.flushAll();
                                        router.post(logout().url);
                                    }}
                                >
                                    <LogOut /> Log out
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </header>

                <div className="flex min-h-0 flex-1">
                    <nav
                        aria-label="Main"
                        className="hidden flex-col gap-3 px-6 pt-8 sm:flex"
                    >
                        {rail.map((item) => {
                            const active = item.match.some((m) =>
                                currentUrl.startsWith(m),
                            );

                            return (
                                <Tooltip key={item.title}>
                                    <TooltipTrigger asChild>
                                        <Link
                                            href={item.href}
                                            viewTransition
                                            aria-label={item.title}
                                            aria-current={
                                                active ? 'page' : undefined
                                            }
                                            className={cn(
                                                'orb size-12',
                                                active &&
                                                    'border-transparent bg-bone text-paper hover:bg-bone',
                                            )}
                                        >
                                            <item.icon className="size-5" />
                                        </Link>
                                    </TooltipTrigger>
                                    <TooltipContent side="right">
                                        {item.title}
                                    </TooltipContent>
                                </Tooltip>
                            );
                        })}
                    </nav>

                    <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto">
                        {children}
                    </main>
                </div>
            </div>
        </div>
    );
}
