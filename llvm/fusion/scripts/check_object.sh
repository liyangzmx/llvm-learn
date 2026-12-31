#!/bin/sh
# Reproduce the AArch64 snapshots in the study guide. Inspect the ELF only.
set -eu
cd "$(dirname "$0")/../examples/analysis"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cp split.ll report.c globals.c map.ld "$work"
cd "$work"
for tool in opt llc clang ld.lld llvm-objdump llvm-readelf; do
    "$tool" --version | grep -m1 '18\.1\.8'
done
opt -S -passes='simplifycfg,verify' split.ll -o choose.ll
opt -S -passes='instcombine,verify' choose.ll -o flat.ll
target=aarch64-unknown-linux-gnu
llc -mtriple="$target" -stop-after=finalize-isel flat.ll -o selected.mir
llc -mtriple="$target" -stop-after=virtregrewriter flat.ll -o assigned.mir
llc -mtriple="$target" flat.ll -o count.s
grep -E '%15:.* = LDRWroX %6, %0' selected.mir
grep -E '\$w11 = LDRWroX .*\$x0, .*\$x10' assigned.mir
grep -E 'bic[[:space:]]+w12, w11, w11, asr #31' count.s
grep -E 'cinc[[:space:]]+w9, w9, lt' count.s
grep -E 'add[[:space:]]+w8, w8, w12' count.s
llc -mtriple="$target" -filetype=obj flat.ll -o count.o
clang -target "$target" -O2 -c report.c globals.c
llvm-objdump -dr report.o > report.txt
grep -E '10: 94000000' report.txt
grep -E 'R_AARCH64_CALL26[[:space:]]+sumAndCount' report.txt
llvm-readelf -s report.o | grep -E 'UND sumAndCount'
llvm-readelf -s count.o | grep -E 'FUNC.*[[:digit:]] sumAndCount'
ld.lld -m aarch64elf -T map.ld -entry=report -z max-page-size=4096 \
    report.o count.o globals.o -o sample.elf
llvm-objdump -d sample.elf | grep -E '10010: 94000008.*0x10030 <sumAndCount>'
llvm-readelf -l sample.elf | grep -E 'LOAD[[:space:]]+0x0*2000 0x0*20000 .*0x0*4 0x0*14 RW'
llvm-readelf -s sample.elf | grep -E '00020004[[:space:]]+16 OBJECT.*record'
llvm-objdump -s -j .data sample.elf | grep -F '05000000'
