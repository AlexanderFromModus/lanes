<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\AvatarImage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class AvatarController extends Controller
{
    public function update(Request $request): RedirectResponse
    {
        $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:10240'],
        ]);

        /** @var User $user */
        $user = $request->user();

        try {
            $image = AvatarImage::fromUpload($request->file('avatar'));
        } catch (RuntimeException $e) {
            throw ValidationException::withMessages(['avatar' => $e->getMessage()]);
        }

        // A new file name each time, so browsers never show a cached old photo.
        $path = 'avatars/'.$user->id.'-'.Str::lower(Str::random(10)).'.webp';
        Storage::disk('public')->put($path, $image);

        $this->deleteFile($user);
        $user->forceFill(['avatar_path' => $path])->save();

        return back();
    }

    public function destroy(Request $request): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        $this->deleteFile($user);
        $user->forceFill(['avatar_path' => null])->save();

        return back();
    }

    private function deleteFile(User $user): void
    {
        if ($user->avatar_path) {
            Storage::disk('public')->delete($user->avatar_path);
        }
    }
}
