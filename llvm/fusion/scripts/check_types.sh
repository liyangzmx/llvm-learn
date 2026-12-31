#!/bin/sh
# Run the native examples first. --llvm also checks the supplied LLVM 18.1.8 IR.
set -eu
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
for opt in -O0 -O2; do
    "${CC:-cc}" -std=c11 -pedantic -Wall -Wextra "$opt" examples/types.c examples/check_types.c -o "$work/check"
    "$work/check"
done
if [ "${1:-}" = --llvm ]; then
    clang -target aarch64-unknown-linux-gnu -ffreestanding -std=c11 \
        -O0 -Xclang -disable-O0-optnone -S -emit-llvm examples/types.c -o "$work/raw.ll"
    opt -S -passes=mem2reg,verify < "$work/raw.ll" > "$work/types.ll"
    diff -u examples/aarch64/types.ll "$work/types.ll"
    printf '%s\n' 'LLVM IR matches examples/aarch64/types.ll'
fi
