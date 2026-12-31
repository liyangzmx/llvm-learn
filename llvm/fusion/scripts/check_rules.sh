#!/bin/sh
# Check the two observable rules, the private environment and the vector tail.
set -eu
cd "$(dirname "$0")/../examples/rules"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
for level in 0 1 2; do
    "${CC:-cc}" -std=c11 -O"$level" -Wall -Wextra -pedantic -Werror check.c rule.c -o "$work/check"
    "$work/check"
done
if [ "${1:-}" = --llvm ]; then
    clang --version | grep -m1 '18\.1\.8'
    for level in 1 2; do
        clang -target aarch64-unknown-linux-gnu -O"$level" -S -emit-llvm rule.c -o "$work/o$level.ll"
        opt -passes=verify -disable-output "$work/o$level.ll"
        sed -n '/^define.* @positive(/,/^}/p' "$work/o$level.ll" > "$work/p$level"
    done
    sed -n '/^define.* @collect(/,/^}/p' "$work/o1.ll" | grep -E 'call i32 %[0-9]+\('
    grep -F 'call i32 @llvm.smax.i32' "$work/p1"
    if grep -E 'call i32 (%[0-9]+|@collect|@above)\(' "$work/p1"; then exit 1; fi
    grep -F 'icmp ult i32 %1, 8' "$work/p2"
    test "$(grep -c 'load <4 x i32>' "$work/p2")" -eq 2
    grep -F 'call i32 @llvm.vector.reduce.add.v4i32' "$work/p2"
    grep -F 'call i32 @llvm.smax.i32' "$work/p2"
fi
