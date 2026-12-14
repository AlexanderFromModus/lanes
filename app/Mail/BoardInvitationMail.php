<?php

namespace App\Mail;

use App\Models\BoardInvitation;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class BoardInvitationMail extends Mailable
{
    use Queueable;

    public function __construct(public BoardInvitation $invitation) {}

    public function envelope(): Envelope
    {
        $inviter = $this->invitation->inviter->name;

        return new Envelope(subject: $inviter.' invited you to '.$this->invitation->board->name.' on '.config('app.name'));
    }

    public function content(): Content
    {
        return new Content(markdown: 'mail.board-invitation', with: [
            'inviter' => $this->invitation->inviter->name,
            'board' => $this->invitation->board->name,
            'url' => $this->invitation->url(),
            'days' => BoardInvitation::DAYS_VALID,
        ]);
    }
}
