<?php

namespace App\Http\Controllers;

use App\Models\Attachment;
use App\Models\Card;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AttachmentController extends Controller
{
    public function store(Request $request, Card $card): RedirectResponse
    {
        $this->authorizeBoard($card->board);

        $request->validate([
            'files' => ['required', 'array', 'max:10'],
            'files.*' => ['file', 'max:'.config('lanes.max_upload_kb')],
        ]);

        foreach ((array) $request->file('files') as $file) {
            $attachment = new Attachment([
                'path' => $file->store('attachments/'.$card->board_id, 'local'),
                'name' => $file->getClientOriginalName(),
                'mime' => $file->getMimeType(),
                'size' => $file->getSize(),
            ]);
            $attachment->card_id = $card->id;
            $attachment->user_id = $request->user()?->id;
            $attachment->save();
        }

        return back();
    }

    /**
     * Files are private: only board members can download them. Images open
     * inline, everything else downloads.
     */
    public function show(Attachment $attachment): StreamedResponse
    {
        $this->authorizeBoard($attachment->card->board, 'view');

        $disposition = $attachment->isImage() ? 'inline' : 'attachment';

        return Storage::disk('local')->response($attachment->path, $attachment->name, [
            // Anything that is not a plain image is served as a download of unknown type,
            // so an uploaded SVG/HTML file can never run in the app's origin.
            'Content-Type' => $attachment->isImage() ? $attachment->mime : 'application/octet-stream',
            'X-Content-Type-Options' => 'nosniff',
            'Content-Security-Policy' => "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
        ], $disposition);
    }

    public function destroy(Attachment $attachment): RedirectResponse
    {
        $this->authorizeBoard($attachment->card->board);

        $attachment->delete();

        return back();
    }
}
