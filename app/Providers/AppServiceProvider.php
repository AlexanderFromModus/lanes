<?php

namespace App\Providers;

use App\Http\Controllers\InvitationController;
use App\Models\User;
use App\Support\BoardChanges;
use App\Support\TrustedProxies;
use Carbon\CarbonImmutable;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->scoped(BoardChanges::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();

        TrustedProxies::configure(config('lanes.trusted_proxies'));

        // Inertia props and API responses are plain arrays, no {"data": ...} envelope.
        JsonResource::withoutWrapping();

        $accept = function (Login|Registered $event) {
            if ($event->user instanceof User && request()->hasSession()) {
                $board = InvitationController::acceptPending(request(), $event->user);

                if ($board) {
                    Inertia::flash('toast', ['type' => 'success', 'message' => 'You joined '.$board->name.'.']);
                    // Fortify redirects to the intended URL after login and sign-up.
                    request()->session()->put('url.intended', route('boards.show', $board));
                }
            }
        };
        Event::listen(Login::class, $accept);
        Event::listen(Registered::class, $accept);

        // One live-update broadcast per touched board, after the response is sent.
        $this->app->terminating(fn () => $this->app->make(BoardChanges::class)->flush());
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
