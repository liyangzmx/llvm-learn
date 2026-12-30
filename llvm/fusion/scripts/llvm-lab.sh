#!/usr/bin/env bash
# Run from any directory. The source tree remains read-only.
set -euo pipefail
cd "$(dirname "$0")/.."
out=$(mktemp -d)
echo "Results in $out"
for tool in clang llvm-as llvm-dis opt llc llvm-objdump; do
  version=$("$tool" --version)
  echo "$tool: $(command -v "$tool")"
  grep -m1 'version 18\.1\.8' <<<"$version"
done
llvm-as examples/step.ll -o "$out/step.bc"
llvm-dis "$out/step.bc" -o "$out/step.roundtrip.ll"
opt -passes=verify -disable-output "$out/step.bc"
# Host code only. Keep system linker choice separate from IR generation.
cat > "$out/step-test.c" <<'EOF'
#include <assert.h>
#include <stdio.h>
int step(int,int);
int stepC(int,int);
int main(void) {
    for (int s=-32;s<=32;++s)
        for (int x=-32;x<=32;++x) {
            int expected = s + (x > 0 ? x : 0);
            assert(step(s,x) == expected && stepC(s,x) == expected);
        }
    puts("4225 step inputs passed");
}
EOF
for optlevel in -O0 -O2; do
  clang "$optlevel" -Wno-override-module -c "$out/step.bc" -o "$out/ll.o"
  clang "$optlevel" -Dstep=stepC -c examples/step.c -o "$out/c.o"
  clang "$optlevel" -c examples/sum.c -o "$out/sum.o"
  cc "$out/step-test.c" "$out/c.o" "$out/ll.o" -o "$out/steps"
  cc examples/check.c "$out/sum.o" -o "$out/check"
  echo "$optlevel"
  "$out/steps"
  "$out/check"
done
# Cross-compilation: inspect only, no target runtime required.
clang -target aarch64-unknown-linux-gnu -ffreestanding -S -emit-llvm \
  -O1 -fno-vectorize -fno-unroll-loops examples/sum.c -o "$out/sum.ll"
opt -passes=verify -disable-output "$out/sum.ll"
llc -verify-machineinstrs -stop-after=finalize-isel "$out/sum.ll" -o "$out/sum.mir"
llc -verify-machineinstrs "$out/sum.ll" -o "$out/sum.s"
llc -filetype=obj "$out/sum.ll" -o "$out/sum.aarch64.o"
llvm-objdump -d "$out/sum.aarch64.o" > "$out/sum.dump"
cat "$out/sum.dump"

# Also check the actual files that the reader sees, even on other hosts.
opt -passes=verify -disable-output examples/aarch64/sum.ll
llc -verify-machineinstrs -run-pass=none examples/aarch64/sum.mir -o /dev/null
# Compare the same loop on either side of the virtual-register rewrite, before
# later scheduling and branch layout. Keep machine code, ignore YAML metadata.
for side in before after; do
  sample="examples/aarch64/sum.$side-ra-rewrite.mir"
  llc -verify-machineinstrs -run-pass=none "$sample" -o /dev/null
  llc -verify-machineinstrs "-stop-$side=virtregrewriter" examples/aarch64/sum.ll -o "$out/$side.mir"
  sed -n '/^body:/,$p' "$sample" > "$out/expected-$side.txt"
  sed -n '/^body:/,$p' "$out/$side.mir" > "$out/actual-$side.txt"
  test -s "$out/expected-$side.txt"
  diff -b -u "$out/expected-$side.txt" "$out/actual-$side.txt"
done
echo "Saved MIR before and after virtregrewriter matches llc"
clang -target aarch64-unknown-linux-gnu -c examples/aarch64/sum.s -o "$out/book.o"
llvm-objdump -d "$out/book.o" > "$out/book.dump"
# Ignore the object pathname and tab spacing in the printed instruction columns.
sed -n '/^Disassembly/,$p' examples/aarch64/sum.dump > "$out/expected.txt"
sed -n '/^Disassembly/,$p' "$out/book.dump" > "$out/actual.txt"
test -s "$out/expected.txt"
diff -b -u "$out/expected.txt" "$out/actual.txt"
echo "Saved IR, MIR and AArch64 assembly/disassembly checks passed"
