import { initials } from '@/lib/board';
import { cn } from '@/lib/utils';

type Props = {
    user: { name: string; avatar?: string | null };
    className?: string;
};

// Profile photo when there is one, otherwise initials on a warm bone disc.
export function UserAvatar({ user, className }: Props) {
    return (
        <span
            className={cn(
                'relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#e9e4d8] to-[#8f8a7d] font-semibold text-night',
                className,
            )}
        >
            {user.avatar ? (
                <img
                    src={user.avatar}
                    alt=""
                    className="size-full object-cover"
                    draggable={false}
                />
            ) : (
                initials(user.name)
            )}
        </span>
    );
}
