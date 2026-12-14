<?php

namespace App\Mcp\Servers;

use App\Mcp\Tools\AddChecklistItemsTool;
use App\Mcp\Tools\AddCommentTool;
use App\Mcp\Tools\CreateCardTool;
use App\Mcp\Tools\CreateListTool;
use App\Mcp\Tools\DeleteCardTool;
use App\Mcp\Tools\GetBoardTool;
use App\Mcp\Tools\GetCardTool;
use App\Mcp\Tools\ListBoardsTool;
use App\Mcp\Tools\MoveCardTool;
use App\Mcp\Tools\SearchCardsTool;
use App\Mcp\Tools\SetChecklistItemTool;
use App\Mcp\Tools\UpdateCardTool;
use Laravel\Mcp\Server;
use Laravel\Mcp\Server\Attributes\Instructions;
use Laravel\Mcp\Server\Attributes\Name;
use Laravel\Mcp\Server\Attributes\Version;

#[Name('Lanes')]
#[Version('1.0.0')]
#[Instructions(<<<'TXT'
Lanes is a kanban app: boards contain lists (columns), lists contain cards.
You act as the user who owns the API token and only see that user's boards.

Start with list-boards to learn board ids, list names, labels and members.
Lists, labels and people can be given by name (case-insensitive); "me" means the token's user.
Use search-cards for questions like "what is overdue" or "what is on my plate this week".
Prefer completing cards (update-card with completed=true) over deleting them; delete only when asked.
Dates are ISO 8601. When the user gives a date without a time, use 17:00 in their timezone.
Changes appear live for anyone who has the board open; results include each card's URL.
TXT)]
class LanesServer extends Server
{
    protected array $tools = [
        ListBoardsTool::class,
        GetBoardTool::class,
        SearchCardsTool::class,
        GetCardTool::class,
        CreateCardTool::class,
        UpdateCardTool::class,
        MoveCardTool::class,
        AddCommentTool::class,
        AddChecklistItemsTool::class,
        SetChecklistItemTool::class,
        CreateListTool::class,
        DeleteCardTool::class,
    ];
}
