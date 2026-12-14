<?php

return [

    /*
    | Open sign-up. Turn this off once everyone who needs an account has one;
    | new accounts can still be made with `php artisan lanes:user`.
    */
    'registration' => (bool) env('LANES_REGISTRATION', true),

    /*
    | Largest attachment, in kilobytes. PHP's upload_max_filesize and
    | post_max_size must be at least this big.
    */
    'max_upload_kb' => (int) env('LANES_MAX_UPLOAD_KB', 20480),

    /*
    | Reverse proxies to trust: "*", one IP or CIDR, or a comma-separated list.
    | Set this when a proxy in front of Lanes terminates TLS, so links use
    | https and the client's real IP is seen. Empty trusts none.
    */
    'trusted_proxies' => env('TRUSTED_PROXIES'),

];
