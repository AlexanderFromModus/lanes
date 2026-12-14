<x-mail::message>
# Join {{ $board }}

{{ $inviter }} invited you to the board **{{ $board }}** on {{ config('app.name') }}.

<x-mail::button :url="$url">
Join the board
</x-mail::button>

The link works for {{ $days }} days. If you did not expect this, you can ignore this email.
</x-mail::message>
