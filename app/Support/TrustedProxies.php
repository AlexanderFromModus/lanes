<?php

namespace App\Support;

use Illuminate\Http\Middleware\TrustProxies;

/**
 * Trust the reverse proxy in front of Lanes (config lanes.trusted_proxies), so
 * a proxy that terminates TLS still gets https URLs and the client's real IP.
 */
class TrustedProxies
{
    /**
     * @param  mixed  $setting  "*", one IP or CIDR, or a comma-separated list; empty trusts none.
     */
    public static function configure(mixed $setting): void
    {
        if (! is_string($setting) || trim($setting) === '') {
            return;
        }

        $setting = trim($setting);

        TrustProxies::at($setting === '*' ? '*' : array_values(array_filter(array_map('trim', explode(',', $setting)))));
    }
}
