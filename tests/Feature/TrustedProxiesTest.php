<?php

use App\Support\TrustedProxies;

$forwarded = ['X-Forwarded-Proto' => 'https', 'X-Forwarded-Host' => 'lanes.example.com'];

test('a trusted proxy that terminates TLS gets https links', function () use ($forwarded) {
    TrustedProxies::configure('*');

    $this->get('http://lanes.test/', $forwarded)
        ->assertRedirect('https://lanes.example.com/dashboard');
});

test('forwarded headers are ignored when no proxy is trusted', function () use ($forwarded) {
    TrustedProxies::configure(null);

    $this->get('http://lanes.test/', $forwarded)
        ->assertRedirect('http://lanes.test/dashboard');
});
