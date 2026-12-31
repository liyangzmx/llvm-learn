#!/bin/sh
# Check the fourth part against an independent calculation.
set -eu
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
for level in -O0 -O2; do
    "${CC:-cc}" -std=c11 -pedantic -Wall -Wextra "$level" examples/visit.c \
        examples/check_visit.c -o "$work/check"
    "$work/check"
done
if [ "${1:-}" = --llvm ]; then
    clang -target aarch64-unknown-linux-gnu -std=c11 -ffreestanding \
        -O0 -Xclang -disable-O0-optnone -fno-discard-value-names \
        -S -emit-llvm examples/visit.c -o "$work/raw.ll"
    opt -S -passes=mem2reg,verify < "$work/raw.ll" > "$work/visit-before.ll"
    opt -S -passes=early-cse,verify < "$work/visit-before.ll" > "$work/visit.ll"
    llc -O0 < "$work/visit.ll" > "$work/visit.s"
    for name in visit-before.ll visit.ll visit.s; do
        diff -u "examples/aarch64/$name" "$work/$name"
    done
    echo "LLVM IR and assembly match"
fi
