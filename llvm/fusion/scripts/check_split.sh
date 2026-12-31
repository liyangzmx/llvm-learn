#!/bin/sh
# Compile hand-written IR using a host compiler that accepts opaque pointers.
set -eu
cd "$(dirname "$0")/../examples/analysis"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
for level in -O0 -O2; do
    "${CLANG:-clang}" -std=c11 "$level" -Wno-override-module check_split.c split.ll -o "$work/run"
    "$work/run"
done
if [ "${1:-}" = --llvm ]; then
    opt -passes='verify,print<domtree>,print<loops>' -disable-output split.ll
    # In the original graph T was a predecessor. It is no longer one here.
    sed 's/%s, %N/%s, %T/' split.ll >"$work/stale.ll"
    if opt -passes=verify -disable-output "$work/stale.ll" 2>"$work/log"; then
        echo "Verifier accepted a stale incoming edge" >&2
        exit 1
    fi
    grep -F 'PHI node entries do not match predecessors' "$work/log"
fi
