<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

class CreateLanesUser extends Command
{
    protected $signature = 'lanes:user {email : Email address} {--name= : Display name (defaults to the part before @)}';

    protected $description = 'Create a verified account and print a one-time password';

    public function handle(): int
    {
        $email = Str::lower((string) $this->argument('email'));

        if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $this->error('That is not a valid email address.');

            return self::FAILURE;
        }

        if (User::where('email', $email)->exists()) {
            $this->error('An account with that email already exists.');

            return self::FAILURE;
        }

        $password = Str::password(16, symbols: false);
        $user = new User([
            'name' => mb_substr((string) ($this->option('name') ?: Str::before($email, '@')), 0, 50),
            'email' => $email,
            'password' => $password,
        ]);
        $user->email_verified_at = now();
        $user->save();

        $this->info("Created {$user->name} <{$email}>.");
        $this->line("Password: {$password}");
        $this->line('Ask them to change it under Settings → Security after logging in.');

        return self::SUCCESS;
    }
}
