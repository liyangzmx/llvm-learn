#!/bin/sh
# Link the same independent test driver against each implementation.
set -eu
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
for opt in -O0 -O2; do
    for fn in sumPositive sumCursor; do
        case $fn in
            sumPositive) src=examples/sum.c ;;
            sumCursor) src=examples/sum_cursor.c ;;
        esac
        "${CC:-cc}" -std=c11 -Wall -Wextra -pedantic "$opt" -c "$src" -o "$work/body.o"
        "${CC:-cc}" -std=c11 -Wall -Wextra -pedantic "-DsumPositive=$fn" examples/check.c "$work/body.o" -o "$work/test"
        printf '%s %s  ' "$fn" "$opt"
        "$work/test"
    done
    "${CC:-cc}" -std=c11 -Wall -Wextra -pedantic "$opt" examples/sum.c examples/repair.c -o "$work/repair"
    printf '8 6\n7 0\n10 10\n' > "$work/expected"
    "$work/repair" > "$work/actual"
    diff -u "$work/expected" "$work/actual"
    printf 'Bracket placement %s  3 pairs passed\n' "$opt"
done
