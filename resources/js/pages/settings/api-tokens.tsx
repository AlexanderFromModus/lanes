import { Head, router, useForm } from '@inertiajs/react';
import { Check, Copy, KeyRound, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { confirmAction } from '@/components/confirm-dialog';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Animated } from '@/components/motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { timeAgo } from '@/lib/board';
import { copyText } from '@/lib/utils';

type Token = {
    id: number;
    name: string;
    created_at: string | null;
    last_used_at: string | null;
};

type Props = {
    tokens: Token[];
    newToken: { name: string; value: string } | null;
    mcpUrl: string;
    apiUrl: string;
};

function CopyBlock({ label, value }: { label: string; value: string }) {
    const [copied, setCopied] = useState(false);

    return (
        <div className="space-y-1.5">
            <p className="text-sm text-dust">{label}</p>
            <div className="flex items-start gap-2 rounded-[18px] border border-tint/10 bg-tint/[0.05] p-3">
                <code className="min-w-0 flex-1 font-mono text-xs leading-relaxed break-all whitespace-pre-wrap text-bone">
                    {value}
                </code>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                        if (await copyText(value)) {
                            setCopied(true);
                            setTimeout(() => setCopied(false), 1800);
                        } else {
                            toast('Select the text and copy it yourself.');
                        }
                    }}
                >
                    {copied ? (
                        <Check className="size-3.5" />
                    ) : (
                        <Copy className="size-3.5" />
                    )}
                    {copied ? 'Copied' : 'Copy'}
                </Button>
            </div>
        </div>
    );
}

export default function ApiTokens({ tokens, newToken, mcpUrl, apiUrl }: Props) {
    const form = useForm({ name: '' });

    return (
        <>
            <Head title="API tokens" />
            <h1 className="sr-only">API tokens</h1>

            <div className="space-y-8">
                <Heading
                    variant="small"
                    title="API tokens"
                    description="Let an AI assistant or a script use Lanes as you. A token can do everything you can; revoke it to cut access."
                />

                {newToken && (
                    <section className="animate-rise space-y-4 rounded-[24px] border border-lime/30 bg-lime/10 p-5">
                        <div>
                            <p className="font-medium text-lime-ink">
                                Token "{newToken.name}" is ready
                            </p>
                            <p className="text-sm text-dust">
                                Copy it now. It is not shown again; if you lose
                                it, create a new one.
                            </p>
                        </div>
                        <CopyBlock label="Token" value={newToken.value} />
                        <CopyBlock
                            label="MCP server config (add it to your assistant's MCP servers)"
                            value={JSON.stringify(
                                {
                                    lanes: {
                                        type: 'http',
                                        url: mcpUrl,
                                        headers: {
                                            Authorization: `Bearer ${newToken.value}`,
                                        },
                                    },
                                },
                                null,
                                2,
                            )}
                        />
                    </section>
                )}

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.post('/settings/api-tokens', {
                            preserveScroll: true,
                            onSuccess: () => form.reset(),
                        });
                    }}
                    className="space-y-2"
                >
                    <div className="flex gap-2">
                        <Input
                            value={form.data.name}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                            placeholder="What will use it, e.g. My assistant"
                            aria-label="Token name"
                            maxLength={60}
                        />
                        <Button
                            type="submit"
                            disabled={form.processing || !form.data.name.trim()}
                        >
                            <KeyRound className="size-4" /> Create token
                        </Button>
                    </div>
                    <InputError message={form.errors.name} />
                </form>

                <section className="space-y-3">
                    <h2 className="font-medium">Your tokens</h2>
                    {tokens.length === 0 ? (
                        <p className="text-sm text-dust">No tokens yet.</p>
                    ) : (
                        <Animated
                            as="ul"
                            className="divide-y divide-tint/8 rounded-[20px] border border-tint/10"
                        >
                            {tokens.map((t) => (
                                <li
                                    key={t.id}
                                    className="flex items-center gap-3 px-4 py-3"
                                >
                                    <KeyRound className="size-4 shrink-0 text-dust" />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate">{t.name}</p>
                                        <p
                                            className="text-xs text-dust"
                                            suppressHydrationWarning
                                        >
                                            Created {timeAgo(t.created_at)},{' '}
                                            {t.last_used_at
                                                ? `last used ${timeAgo(t.last_used_at)}`
                                                : 'never used'}
                                        </p>
                                    </div>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="text-dust"
                                        onClick={async () => {
                                            const ok = await confirmAction({
                                                title: `Revoke "${t.name}"?`,
                                                description:
                                                    'Anything using this token loses access immediately.',
                                                confirmLabel: 'Revoke',
                                                destructive: true,
                                            });

                                            if (ok) {
                                                router.delete(
                                                    `/settings/api-tokens/${t.id}`,
                                                    { preserveScroll: true },
                                                );
                                            }
                                        }}
                                    >
                                        <Trash2 className="size-3.5" /> Revoke
                                    </Button>
                                </li>
                            ))}
                        </Animated>
                    )}
                </section>

                <section className="space-y-2 text-sm text-dust">
                    <h2 className="font-medium text-bone">Where to use it</h2>
                    <p>
                        MCP server for assistants:{' '}
                        <code className="font-mono text-xs text-bone">
                            {mcpUrl}
                        </code>
                    </p>
                    <p>
                        REST API for scripts:{' '}
                        <code className="font-mono text-xs text-bone">
                            {apiUrl}
                        </code>
                    </p>
                    <p>
                        Send the token as{' '}
                        <code className="font-mono text-xs text-bone">
                            Authorization: Bearer &lt;token&gt;
                        </code>
                        .
                    </p>
                </section>
            </div>
        </>
    );
}

ApiTokens.layout = {
    breadcrumbs: [{ title: 'API tokens', href: '/settings/api-tokens' }],
};
