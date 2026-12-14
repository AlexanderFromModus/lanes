<?php

namespace App\Support;

use Illuminate\Contracts\Database\Query\Builder;

/**
 * "Contains" search where % and _ in the search term are literal characters.
 */
class Like
{
    /**
     * The escape character. Not a backslash: MySQL treats "\" inside a string
     * literal as an escape itself, so ESCAPE '\' is a syntax error there.
     */
    private const ESCAPE = '!';

    /**
     * @template TBuilder of Builder
     *
     * @param  TBuilder  $query
     * @param  list<string>  $columns
     * @return TBuilder
     */
    public static function anyColumn($query, array $columns, string $term)
    {
        $e = self::ESCAPE;
        $pattern = '%'.str_replace([$e, '%', '_'], [$e.$e, $e.'%', $e.'_'], $term).'%';

        $query->where(function ($q) use ($columns, $pattern, $e) {
            foreach ($columns as $column) {
                $q->orWhereRaw($column." LIKE ? ESCAPE '".$e."'", [$pattern]);
            }
        });

        return $query;
    }
}
