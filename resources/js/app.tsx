import { createInertiaApp, router } from '@inertiajs/react';
import { ConfirmHost } from '@/components/confirm-dialog';
import { initializeTheme } from '@/hooks/use-appearance';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { configureEcho, echo } from '@laravel/echo-react';

// With VITE_REVERB_HOST set at build time (local development), Echo connects
// to that host directly. Without it (the Docker image), the websocket runs on
// the page's own host and port, where the web server proxies /app to Reverb,
// and the key comes from the page so one build works on any domain.
const reverbKey =
    import.meta.env.VITE_REVERB_APP_KEY ||
    (typeof document !== 'undefined'
        ? document
              .querySelector('meta[name="reverb-key"]')
              ?.getAttribute('content')
        : undefined);

if (import.meta.env.VITE_REVERB_HOST || typeof window === 'undefined') {
    configureEcho({ broadcaster: 'reverb', key: reverbKey ?? undefined });
} else {
    const secure = window.location.protocol === 'https:';
    const port = Number(window.location.port) || (secure ? 443 : 80);

    configureEcho({
        broadcaster: 'reverb',
        key: reverbKey ?? undefined,
        wsHost: window.location.hostname,
        wsPort: port,
        wssPort: port,
        forceTLS: secure,
        enabledTransports: ['ws', 'wss'],
    });
}

// Tag requests with this tab's websocket id: the server then skips this tab
// when it broadcasts the change, so you don't reload for your own edits.
router.on('before', (event) => {
    if (typeof window === 'undefined') {
        return;
    }

    const visit = event.detail.visit;
    const socketId = echo().socketId();

    if (socketId) {
        visit.headers = { ...visit.headers, 'X-Socket-ID': socketId };
    }

    if (
        visit.method === 'get' &&
        visit.only.length === 0 &&
        !visit.async &&
        !visit.prefetch
    ) {
        visit.viewTransition = true;
    }
});

const appName = import.meta.env.VITE_APP_NAME || 'Lanes';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <Toaster />
                <ConfirmHost />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#FF6A2B',
    },
});

// Light, dark or follow the system (Settings → Appearance).
initializeTheme();
