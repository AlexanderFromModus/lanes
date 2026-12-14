<?php

namespace App\Support;

/**
 * The largest file an upload can really be: the app's own limit, capped by
 * PHP's upload_max_filesize and post_max_size (often only 2-8 MB by default).
 */
class UploadLimit
{
    public static function bytes(): int
    {
        return min(
            (int) config('lanes.max_upload_kb') * 1024,
            self::iniBytes((string) ini_get('upload_max_filesize')),
            self::iniBytes((string) ini_get('post_max_size')),
        );
    }

    private static function iniBytes(string $value): int
    {
        $value = trim($value);

        if ($value === '' || $value === '0' || $value === '-1') {
            return PHP_INT_MAX;
        }

        $number = (int) $value;

        return match (strtolower(substr($value, -1))) {
            'g' => $number * 1024 ** 3,
            'm' => $number * 1024 ** 2,
            'k' => $number * 1024,
            default => $number,
        };
    }
}
