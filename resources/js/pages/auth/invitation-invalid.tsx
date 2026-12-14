import { Head } from '@inertiajs/react';
import TextLink from '@/components/text-link';
import { home } from '@/routes';

export default function InvitationInvalid() {
    return (
        <>
            <Head title="Invite expired" />
            <p className="text-sm leading-relaxed text-bone/90">
                This link has expired, was already used, or the invite was taken
                back. Ask the board owner to send a new one.
            </p>
            <div className="mt-6 text-sm text-dust">
                <TextLink href={home()}>Go to Lanes</TextLink>
            </div>
        </>
    );
}

InvitationInvalid.layout = {
    title: 'This invite no longer works',
};
