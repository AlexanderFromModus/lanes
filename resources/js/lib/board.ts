// Colour tokens shared by boards and labels. Full class names so Tailwind keeps them.
export const boardColors: Record<string, string> = {
    slate: 'bg-slate-600',
    blue: 'bg-blue-600',
    green: 'bg-emerald-600',
    orange: 'bg-orange-500',
    red: 'bg-rose-600',
    purple: 'bg-violet-600',
    pink: 'bg-pink-500',
    teal: 'bg-teal-600',
};

export const boardBackgrounds: Record<string, string> = {
    slate: 'from-slate-700 to-slate-900',
    blue: 'from-blue-600 to-indigo-800',
    green: 'from-emerald-600 to-teal-800',
    orange: 'from-orange-500 to-rose-700',
    red: 'from-rose-600 to-red-900',
    purple: 'from-violet-600 to-purple-900',
    pink: 'from-pink-500 to-fuchsia-800',
    teal: 'from-teal-500 to-cyan-800',
};

// Label colours, tuned to sit with Ember and Amber on the warm dark glass.
export const labelColors: Record<string, string> = {
    green: 'bg-[#7fcf6a] text-night',
    yellow: 'bg-amber text-night',
    orange: 'bg-ember text-night',
    red: 'bg-[#e5484d] text-white',
    purple: 'bg-[#a78bfa] text-night',
    blue: 'bg-[#6b9cf0] text-night',
    sky: 'bg-[#67c7e0] text-night',
    lime: 'bg-lime text-night',
    pink: 'bg-[#ee8bc4] text-night',
    black: 'bg-[#5d5a52] text-white',
};

export function dueState(
    dueAt: string | null,
    completedAt: string | null,
): 'done' | 'overdue' | 'soon' | 'later' | null {
    if (!dueAt) {
        return null;
    }

    if (completedAt) {
        return 'done';
    }

    const diff = new Date(dueAt).getTime() - Date.now();

    if (diff < 0) {
        return 'overdue';
    }

    return diff < 1000 * 60 * 60 * 24 ? 'soon' : 'later';
}

export function formatDue(dueAt: string): string {
    return new Date(dueAt).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
    });
}

export function formatBytes(bytes: number): string {
    if (bytes < 1024) {
        return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(0)} KB`;
    }

    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function initials(name: string): string {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
}

export function timeAgo(iso: string | null): string {
    if (!iso) {
        return '';
    }

    const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);

    if (minutes < 1) {
        return 'just now';
    }

    if (minutes < 60) {
        return `${minutes}m ago`;
    }

    const hours = Math.round(minutes / 60);

    if (hours < 24) {
        return `${hours}h ago`;
    }

    return `${Math.round(hours / 24)}d ago`;
}

// Board icon tile: a soft gradient squircle, like an app icon.
export const boardTiles: Record<string, string> = {
    slate: 'from-[#cfd6de] via-[#7b8794] to-[#3b434c]',
    blue: 'from-[#b7cdfb] via-[#4f7fe0] to-[#22397a]',
    green: 'from-[#c4f0d6] via-[#3fae78] to-[#1d5a3c]',
    orange: 'from-[#ffd2b8] via-[#ff7a3d] to-[#9c3412]',
    red: 'from-[#ffc6c2] via-[#e5544d] to-[#7d1f1b]',
    purple: 'from-[#ddd0ff] via-[#8d67f0] to-[#3f2482]',
    pink: 'from-[#ffd0ea] via-[#e865ad] to-[#7f2257]',
    teal: 'from-[#c2f1ef] via-[#2fb0ac] to-[#145a58]',
};

// Solid accent per label/list colour, for tints and dots.
export const accentHex: Record<string, string> = {
    green: '#7fcf6a',
    yellow: '#f6b132',
    orange: '#ff6a2b',
    red: '#e5484d',
    purple: '#a78bfa',
    blue: '#6b9cf0',
    sky: '#67c7e0',
    lime: '#b4ec5c',
    pink: '#ee8bc4',
    black: '#8a857a',
};
