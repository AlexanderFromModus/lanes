<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Http\Controllers\InvitationController;
use App\Models\BoardInvitation;
use App\Models\User;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules, ProfileValidationRules;

    /**
     * Validate and create a newly registered user.
     *
     * @param  array<string, string>  $input
     */
    public function create(array $input): User
    {
        Validator::make($input, [
            ...$this->profileRules(),
            'password' => $this->passwordRules(),
        ])->validate();

        // With open sign-up off, only someone holding an invite (or invited by email) can register.
        if (! config('lanes.registration')) {
            $invited = InvitationController::pending(request()) !== null
                || BoardInvitation::valid()->where('email', strtolower($input['email']))->exists();

            if (! $invited) {
                throw ValidationException::withMessages([
                    'email' => 'Sign-up is by invite only. Ask a board owner to invite you.',
                ]);
            }
        }

        return User::create([
            'name' => $input['name'],
            'email' => $input['email'],
            'password' => $input['password'],
        ]);
    }
}
