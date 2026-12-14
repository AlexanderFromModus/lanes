import { Form, Head, router, usePage } from '@inertiajs/react';
import { useRef, useState } from 'react';
import { Link } from '@inertiajs/react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import DeleteUser from '@/components/delete-user';
import Heading from '@/components/heading';
import { UserAvatar } from '@/components/user-avatar';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { edit } from '@/routes/profile';
import type { Auth } from '@/types';
import { send } from '@/routes/verification';

type PageProps = {
    auth: Auth;
};

export default function Profile({
    mustVerifyEmail,
    status,
}: {
    mustVerifyEmail: boolean;
    status?: string;
}) {
    const { auth } = usePage<PageProps>().props;
    const photoInput = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(false);
    const [photoError, setPhotoError] = useState<string | undefined>();

    const uploadPhoto = (file: File) => {
        setPhotoError(undefined);
        router.post(
            '/settings/avatar',
            { avatar: file },
            {
                forceFormData: true,
                preserveScroll: true,
                onStart: () => setUploading(true),
                onFinish: () => setUploading(false),
                onError: (errors) => setPhotoError(errors.avatar),
            },
        );
    };

    return (
        <>
            <Head title="Profile settings" />

            <h1 className="sr-only">Profile settings</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Profile"
                    description="Update your name and email address"
                />

                <div className="flex items-center gap-5">
                    <button
                        type="button"
                        onClick={() => photoInput.current?.click()}
                        aria-label="Change profile photo"
                        className="group relative rounded-full focus-visible:ring-2 focus-visible:ring-ember focus-visible:ring-offset-2 focus-visible:ring-offset-paper focus-visible:outline-none"
                    >
                        <UserAvatar
                            user={auth.user}
                            className={
                                'size-20 text-2xl' +
                                (uploading ? ' opacity-50' : '')
                            }
                        />
                        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/55 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100">
                            Change
                        </span>
                    </button>
                    <div className="space-y-2">
                        <div className="flex flex-wrap gap-2">
                            <Button
                                type="button"
                                size="sm"
                                disabled={uploading}
                                onClick={() => photoInput.current?.click()}
                            >
                                {uploading
                                    ? 'Uploading…'
                                    : auth.user.avatar
                                      ? 'Change photo'
                                      : 'Upload a photo'}
                            </Button>
                            {auth.user.avatar && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="text-dust"
                                    disabled={uploading}
                                    onClick={() =>
                                        router.delete('/settings/avatar', {
                                            preserveScroll: true,
                                        })
                                    }
                                >
                                    Remove
                                </Button>
                            )}
                        </div>
                        <p className="text-sm text-dust">
                            JPG, PNG or WebP up to 10 MB. It is cropped to a
                            square.
                        </p>
                        <InputError message={photoError} />
                    </div>
                    <input
                        ref={photoInput}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        hidden
                        onChange={(e) => {
                            const file = e.target.files?.[0];

                            if (file) {
                                uploadPhoto(file);
                            }

                            e.target.value = '';
                        }}
                    />
                </div>

                <Form
                    {...ProfileController.update.form()}
                    options={{
                        preserveScroll: true,
                    }}
                    className="space-y-6"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="name">Name</Label>

                                <Input
                                    id="name"
                                    className="mt-1 block w-full"
                                    defaultValue={auth.user.name}
                                    name="name"
                                    maxLength={50}
                                    required
                                    autoComplete="name"
                                    placeholder="Full name"
                                />

                                <InputError
                                    className="mt-2"
                                    message={errors.name}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="email">Email address</Label>

                                <Input
                                    id="email"
                                    type="email"
                                    className="mt-1 block w-full"
                                    defaultValue={auth.user.email}
                                    name="email"
                                    required
                                    autoComplete="username"
                                    placeholder="Email address"
                                />

                                <InputError
                                    className="mt-2"
                                    message={errors.email}
                                />
                            </div>

                            {mustVerifyEmail &&
                                auth.user.email_verified_at === null && (
                                    <div>
                                        <p className="-mt-4 text-sm text-muted-foreground">
                                            Your email address is unverified.{' '}
                                            <Link
                                                href={send()}
                                                as="button"
                                                className="text-foreground underline decoration-neutral-300 underline-offset-4 transition-colors duration-300 ease-out hover:decoration-current! dark:decoration-neutral-500"
                                            >
                                                Click here to re-send the
                                                verification email.
                                            </Link>
                                        </p>

                                        {status ===
                                            'verification-link-sent' && (
                                            <div className="mt-2 text-sm font-medium text-green-600">
                                                A new verification link has been
                                                sent to your email address.
                                            </div>
                                        )}
                                    </div>
                                )}

                            <div className="flex items-center gap-4">
                                <Button
                                    disabled={processing}
                                    data-test="update-profile-button"
                                >
                                    Save
                                </Button>
                            </div>
                        </>
                    )}
                </Form>
            </div>

            <DeleteUser />
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Profile settings',
            href: edit(),
        },
    ],
};
