<?php

use App\Http\Controllers\Api\BoardController;
use App\Http\Controllers\Api\CardController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
| Token API (Settings → API tokens). Send "Authorization: Bearer <token>".
*/
Route::prefix('v1')->middleware(['auth:sanctum', 'throttle:120,1'])->group(function () {
    Route::get('me', fn (Request $request) => $request->user()?->only(['id', 'name', 'email']));

    Route::get('boards', [BoardController::class, 'index']);
    Route::get('boards/{board}', [BoardController::class, 'show']);
    Route::post('boards/{board}/lists', [BoardController::class, 'storeList']);

    Route::get('cards', [CardController::class, 'index']);
    Route::post('lists/{list}/cards', [CardController::class, 'store']);
    Route::get('cards/{card}', [CardController::class, 'show']);
    Route::patch('cards/{card}', [CardController::class, 'update']);
    Route::delete('cards/{card}', [CardController::class, 'destroy']);
    Route::post('cards/{card}/comments', [CardController::class, 'comment']);
});
