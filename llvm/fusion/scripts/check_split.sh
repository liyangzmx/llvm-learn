#!/bin/sh
# Compile hand-written IR using a host compiler that accepts opaque pointers.
set -eu
cd "$(dirname "$0")/../examples/analysis"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
exercise() {
    for level in -O0 -O2; do
        echo "Testing $(basename "$1") at $level"
        "${CLANG:-clang}" -std=c11 "$level" -Wno-override-module check_split.c "$1" -o "$work/run"
        "$work/run"
    done
}
exercise split.ll
if [ "${1:-}" = --llvm ]; then
    opt -passes='verify,print<domtree>,print<loops>' -disable-output split.ll
    opt -S -passes='simplifycfg,verify' split.ll -o "$work/choose.ll"
    opt -S -passes='instcombine,verify' "$work/choose.ll" -o "$work/flat.ll"
    test "$(grep -c ' = select ' "$work/choose.ll")" -eq 2
    grep -F 'icmp slt i32 %v, 1' "$work/flat.ll"
    grep -F 'call i32 @llvm.smax.i32' "$work/flat.ll"
    exercise "$work/choose.ll"
    exercise "$work/flat.ll"
    # In the original graph T was a predecessor. It is no longer one here.
    sed 's/%s, %N/%s, %T/' split.ll >"$work/stale.ll"
    if opt -passes=verify -disable-output "$work/stale.ll" 2>"$work/log"; then
        echo "Verifier accepted a stale incoming edge" >&2
        exit 1
    fi
    grep -F 'PHI node entries do not match predecessors' "$work/log"
fi
