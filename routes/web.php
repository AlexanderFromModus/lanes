<?php

use App\Http\Controllers\AttachmentController;
use App\Http\Controllers\BoardController;
use App\Http\Controllers\BoardListController;
use App\Http\Controllers\BoardMemberController;
use App\Http\Controllers\CardController;
use App\Http\Controllers\CardMemberController;
use App\Http\Controllers\ChecklistController;
use App\Http\Controllers\CommentController;
use App\Http\Controllers\InvitationController;
use App\Http\Controllers\LabelController;
use Illuminate\Support\Facades\Route;

// No landing page: guests land on the login screen, everyone else on their boards.
Route::redirect('/', '/dashboard')->name('home');

// Invite links work logged in or out: guests are sent to log in or sign up first.
Route::get('invitations/{token}', [InvitationController::class, 'show'])->name('invitations.show');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [BoardController::class, 'index'])->name('dashboard');

    // Boards
    Route::post('boards', [BoardController::class, 'store'])->name('boards.store');
    Route::get('boards/{board}', [BoardController::class, 'show'])->name('boards.show');
    Route::get('boards/{board}/cards/{card}', [BoardController::class, 'show'])->name('boards.cards.show')->scopeBindings();
    Route::patch('boards/{board}', [BoardController::class, 'update'])->name('boards.update');
    Route::delete('boards/{board}', [BoardController::class, 'destroy'])->name('boards.destroy');

    Route::post('boards/{board}/members', [BoardMemberController::class, 'store'])->name('boards.members.store');
    Route::delete('boards/{board}/members/{user}', [BoardMemberController::class, 'destroy'])->name('boards.members.destroy');
    Route::delete('invitations/{invitation}', [InvitationController::class, 'destroy'])->name('invitations.destroy');

    // Lists
    Route::post('boards/{board}/lists', [BoardListController::class, 'store'])->name('lists.store');
    Route::put('boards/{board}/lists/order', [BoardListController::class, 'reorder'])->name('lists.reorder');
    Route::patch('lists/{list}', [BoardListController::class, 'update'])->name('lists.update');
    Route::delete('lists/{list}', [BoardListController::class, 'destroy'])->name('lists.destroy');

    // Cards
    Route::post('lists/{list}/cards', [CardController::class, 'store'])->name('cards.store');
    Route::patch('cards/{card}', [CardController::class, 'update'])->name('cards.update');
    Route::put('cards/{card}/move', [CardController::class, 'move'])->name('cards.move');
    Route::delete('cards/{card}', [CardController::class, 'destroy'])->name('cards.destroy');

    // Labels and assignees
    Route::post('boards/{board}/labels', [LabelController::class, 'store'])->name('labels.store');
    Route::patch('labels/{label}', [LabelController::class, 'update'])->name('labels.update');
    Route::delete('labels/{label}', [LabelController::class, 'destroy'])->name('labels.destroy');
    Route::put('cards/{card}/labels/{label}', [LabelController::class, 'toggle'])->name('cards.labels.toggle');
    Route::put('cards/{card}/members/{user}', [CardMemberController::class, 'toggle'])->name('cards.members.toggle');

    // Checklists
    Route::post('cards/{card}/checklists', [ChecklistController::class, 'store'])->name('checklists.store');
    Route::patch('checklists/{checklist}', [ChecklistController::class, 'update'])->name('checklists.update');
    Route::delete('checklists/{checklist}', [ChecklistController::class, 'destroy'])->name('checklists.destroy');
    Route::post('checklists/{checklist}/items', [ChecklistController::class, 'storeItem'])->name('checklist-items.store');
    Route::patch('checklist-items/{item}', [ChecklistController::class, 'updateItem'])->name('checklist-items.update');
    Route::delete('checklist-items/{item}', [ChecklistController::class, 'destroyItem'])->name('checklist-items.destroy');

    // Comments and attachments
    Route::post('cards/{card}/comments', [CommentController::class, 'store'])->name('comments.store');
    Route::delete('comments/{comment}', [CommentController::class, 'destroy'])->name('comments.destroy');
    Route::post('cards/{card}/attachments', [AttachmentController::class, 'store'])->name('attachments.store');
    Route::get('attachments/{attachment}', [AttachmentController::class, 'show'])->name('attachments.show');
    Route::delete('attachments/{attachment}', [AttachmentController::class, 'destroy'])->name('attachments.destroy');
});

require __DIR__.'/settings.php';
