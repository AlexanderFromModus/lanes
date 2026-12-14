<?php

use App\Mcp\Servers\LanesServer;
use Laravel\Mcp\Facades\Mcp;

// MCP endpoint for AI assistants and other MCP clients. Authenticate with a personal
// token from Settings → API tokens: "Authorization: Bearer <token>".
Mcp::web('/mcp', LanesServer::class)->middleware(['auth:sanctum', 'throttle:120,1']);
