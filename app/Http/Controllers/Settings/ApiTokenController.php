<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Sanctum\PersonalAccessToken;

/**
 * Personal tokens for assistants (MCP) and scripts (REST API). A token acts
 * as you, with your access; the plain value is shown once, right after creation.
 */
class ApiTokenController extends Controller
{
    public function index(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();

        return Inertia::render('settings/api-tokens', [
            'tokens' => $user->tokens()->latest()->get()->map(fn (PersonalAccessToken $t) => [
                'id' => $t->id,
                'name' => $t->name,
                'created_at' => $t->created_at?->toIso8601String(),
                'last_used_at' => $t->last_used_at?->toIso8601String(),
            ]),
            'newToken' => $request->session()->get('new_token'),
            'mcpUrl' => url('/mcp'),
            'apiUrl' => url('/api/v1'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:60']]);

        /** @var User $user */
        $user = $request->user();
        $token = $user->createToken($data['name']);

        return to_route('api-tokens.index')->with('new_token', [
            'name' => $data['name'],
            'value' => $token->plainTextToken,
        ]);
    }

    public function destroy(Request $request, int $token): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        $user->tokens()->whereKey($token)->delete();

        return to_route('api-tokens.index');
    }
}
