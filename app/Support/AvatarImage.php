<?php

namespace App\Support;

use GdImage;
use Illuminate\Http\UploadedFile;
use RuntimeException;

/**
 * Turns an uploaded photo into a small square WebP: centre-cropped,
 * scaled to 256 px and upright (EXIF), transparency kept.
 */
class AvatarImage
{
    public const SIZE = 256;

    /** Anything bigger than a 50 MP photo is refused before it is decoded. */
    public const MAX_PIXELS = 50_000_000;

    public static function fromUpload(UploadedFile $file): string
    {
        $path = $file->getRealPath();
        $info = @getimagesize($path);

        if ($info === false) {
            throw new RuntimeException('That file is not an image we can read.');
        }

        if ($info[0] * $info[1] > self::MAX_PIXELS) {
            throw new RuntimeException('That image is too large. Use a photo of 50 megapixels or less.');
        }

        // Decoding needs about 4 bytes per pixel; make room for one full-size copy.
        $needed = (int) ($info[0] * $info[1] * 5 + 64 * 1024 * 1024);
        if (self::bytes((string) ini_get('memory_limit')) < $needed) {
            @ini_set('memory_limit', (string) $needed);
        }

        $source = @imagecreatefromstring((string) file_get_contents($path));

        if ($source === false) {
            throw new RuntimeException('That file is not an image we can read.');
        }

        $width = imagesx($source);
        $height = imagesy($source);
        $side = min($width, $height);

        $square = imagecreatetruecolor(self::SIZE, self::SIZE);
        imagealphablending($square, false);
        imagesavealpha($square, true);
        imagefill($square, 0, 0, (int) imagecolorallocatealpha($square, 0, 0, 0, 127));
        imagecopyresampled(
            $square, $source,
            0, 0, intdiv($width - $side, 2), intdiv($height - $side, 2),
            self::SIZE, self::SIZE, $side, $side,
        );
        imagedestroy($source);

        // A centre crop is the same before or after a quarter turn, so rotating
        // the small square is equivalent and far cheaper than rotating the photo.
        $square = self::upright($square, $path);

        ob_start();
        imagewebp($square, null, 86);

        return (string) ob_get_clean();
    }

    private static function upright(GdImage $image, string $path): GdImage
    {
        if (! function_exists('exif_read_data')) {
            return $image;
        }

        $exif = @exif_read_data($path);
        $angle = match ((int) ($exif['Orientation'] ?? 1)) {
            3 => 180,
            6 => -90,
            8 => 90,
            default => 0,
        };

        if ($angle === 0) {
            return $image;
        }

        $rotated = imagerotate($image, $angle, (int) imagecolorallocatealpha($image, 0, 0, 0, 127));

        if ($rotated === false) {
            return $image;
        }

        imagesavealpha($rotated, true);

        return $rotated;
    }

    private static function bytes(string $value): int
    {
        $value = trim($value);

        if ($value === '-1') {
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
