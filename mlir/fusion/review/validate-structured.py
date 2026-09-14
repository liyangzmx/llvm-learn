#!/usr/bin/env python3
"""Recheck complete MLIR examples and derivations in fusion chapters 16–22."""
import argparse
import json
from pathlib import Path
import re
import shlex
import subprocess
import tempfile

parser = argparse.ArgumentParser()
parser.add_argument('--mlir-opt', default='/opt/llvm-project/build/bin/mlir-opt')
parser.add_argument('--output-dir', type=Path)
parser.add_argument('--mlir-translate', default='/opt/llvm-project/build/bin/mlir-translate')
args = parser.parse_args()
root = Path(__file__).resolve().parent.parent
work = args.output_dir or Path(tempfile.mkdtemp(prefix='fusion-structured-'))
work.mkdir(parents=True, exist_ok=True)
results = []
paths = sorted((root / 'part4-structured').glob('*.md'))
paths += sorted((root / 'part5-targets').glob('2[12]-*.md'))
for chapter in paths:
    for number, block in enumerate(re.findall(r'```mlir\n(.*?)```', chapter.read_text(), re.S), 1):
        if not any(marker in block for marker in ('func.func', 'gpu.func', 'pdl.pattern', 'irdl.dialect')):
            continue
        fixture = work / f'{chapter.stem}-block{number}.mlir'
        fixture.write_text(block)
        pipelines = [[]]
        if chapter.name.startswith('16-') and number == 1:
            pipelines += [['--convert-linalg-to-affine-loops'], ['--convert-linalg-to-loops']]
        if 'transform.named_sequence' in block:
            pipelines.append(['--transform-interpreter'])
        if 'pdl.pattern' in block:
            pipelines.append(['--convert-pdl-to-pdl-interp'])
        if 'gpu.launch blocks' in block:
            pipelines.append(['--gpu-kernel-outlining'])
        if chapter.name.startswith('21-') and 'gpu.func @matmul' in block:
            pipelines.append(['--pass-pipeline=builtin.module(gpu.module(convert-gpu-to-nvvm))'])
        if chapter.name.startswith('22-') and 'vector.contract' in block:
            pipelines.append(['--convert-vector-to-gpu=use-nvgpu'])
        if chapter.name.startswith('22-') and any(name in block for name in ('nvgpu.ldmatrix', 'nvgpu.mma.sync')):
            pipelines.append(['--convert-nvgpu-to-nvvm'])
        if '@transpose_then_scale' in block:
            pipelines.append(['--linalg-fuse-elementwise-ops'])
        if '@quotient_remainder' in block:
            pipelines.append(['--lower-affine'])
        if '@producer_consumer' in block:
            pipelines += [['--affine-loop-fusion'], ['--affine-loop-fusion', '--affine-scalrep']]
        if '@two_rows' in block:
            pipelines += [['--convert-vector-to-scf'], ['--convert-vector-to-scf=full-unroll']]
        if '@copy_stride' in block:
            pipelines.append(['--pass-pipeline=builtin.module(gpu.module(convert-gpu-to-nvvm))'])
        if chapter.name.startswith('22-') and 'vector.contract' in block:
            pipelines.append(['--convert-vector-to-gpu=use-nvgpu', '--canonicalize'])
        if '@load_fragment' in block:
            pipelines.append(['--convert-nvgpu-to-nvvm', '--convert-func-to-llvm', '--reconcile-unrealized-casts'])
        for check, pipeline in enumerate(pipelines):
            command = [args.mlir_opt, str(fixture), *pipeline]
            proc = subprocess.run(command, capture_output=True, text=True)
            output = work / f'{fixture.stem}-check{check}.out.mlir'
            output.write_text(proc.stdout)
            results.append(dict(chapter=str(chapter.relative_to(root)), mlir_block=number,
                                command=shlex.join(command), status=proc.returncode,
                                diagnostic=proc.stderr, output=str(output)))
            if proc.returncode:
                raise RuntimeError(f'{chapter.name} block {number}: {proc.stderr}')
expected = {
    '16-linalg-block1-check1.out.mlir': ['affine.for', 'affine.load', 'affine.store'],
    '16-linalg-block1-check2.out.mlir': ['scf.for', 'memref.load', 'memref.store'],
    '20-transform-block1-check1.out.mlir': ['scf.for', 'memref.subview', 'memref<3x2xf32, strided<[4, 1]'],
    '20-transform-block2-check1.out.mlir': ['pdl_interp'],
    '21-gpu-block1-check1.out.mlir': ['gpu.launch_func', 'gpu.module', 'gpu.func'],
    '21-gpu-block2-check1.out.mlir': ['nvvm.read.ptx.sreg.tid.x', 'llvm.func'],
    '22-nvgpu-nvvm-block1-check1.out.mlir': ['nvgpu.ldmatrix', 'nvgpu.mma.sync', 'vector<2x4xi8>'],
    '22-nvgpu-nvvm-block2-check1.out.mlir': ['nvvm.ldmatrix', '!llvm.struct<(i32, i32, i32, i32)>', 'llvm.bitcast'],
    '22-nvgpu-nvvm-block3-check1.out.mlir': ['nvvm.mma.sync', 'llvm.extractvalue', 'llvm.insertvalue'],
}
expected.update({
    '16-linalg-block5-check1.out.mlir': ['affine_map<(d0, d1) -> (d1, d0)>', 'arith.mulf'],
    '17-affine-block3-check1.out.mlir': ['arith.divsi', 'arith.remsi', 'arith.select'],
    '18-tiling-fusion-block2-check1.out.mlir': ['memref.alloc', 'affine.store', 'affine.load'],
    '18-tiling-fusion-block2-check2.out.mlir': ['arith.addf', 'arith.mulf', 'affine.store'],
    '19-vector-block6-check1.out.mlir': ['scf.for', 'vector.type_cast', 'memref<2xvector<3xf32>>'],
    '19-vector-block6-check2.out.mlir': ['vector.transfer_read', 'arith.cmpi'],
    '20-transform-block4-check1.out.mlir': ['func.func @first', 'func.func @second'],
    '21-gpu-block3-check1.out.mlir': ['nvvm.read.ptx.sreg.nctaid.x', 'llvm.func'],
    '22-nvgpu-nvvm-block1-check2.out.mlir': ['nvgpu.mma.sync'],
    '22-nvgpu-nvvm-block2-check2.out.mlir': ['llvm.func', 'nvvm.ldmatrix'],
})
for output, patterns in expected.items():
    text = (work / output).read_text()
    for pattern in patterns:
        assert pattern in text, (output, pattern)
A = [[1, 2, 3], [4, 5, 6]]
W = [[1, 0, 2, 1], [0, 1, 3, 1], [1, 1, 0, 2]]
assert sum(A[1][k] * W[k][2] for k in range(3)) == 23
assert len([(i, j) for i in range(3) for j in range(i, 4)]) == 9
assert [(x, x // 4, x % 4) for x in (8, 9)] == [(8, 2, 0), (9, 2, 1)]
def schedule(i, j):
    return i // 2, j // 2, i % 2, j % 2
assert (0, 2) < (1, 1) and schedule(0, 2) > schedule(1, 1)
assert sum(2 for _ in range(7)) == 14
assert len(range(0, 5)) + len(range(4, 8)) == 9
output_coords = [(lane // 4 + 8 * r, 2 * (lane % 4) + c)
                 for lane in range(32) for r in range(2) for c in range(2)]
assert len(output_coords) == len(set(output_coords)) == 128 and set(output_coords) == {
    (m, n) for m in range(16) for n in range(8)}
b_coords = [(lane // 4, 4 * (lane % 4) + 16 * r + c)
            for lane in range(32) for r in range(2) for c in range(4)]
assert len(b_coords) == len(set(b_coords)) == 256 and set(b_coords) == {
    (n, k) for n in range(8) for k in range(32)}
assert (work / '16-linalg-block5-check1.out.mlir').read_text().count('linalg.generic') == 1
assert (work / '18-tiling-fusion-block2-check1.out.mlir').read_text().count('affine.for') == 1
assert 'memref.alloc' not in (work / '18-tiling-fusion-block2-check2.out.mlir').read_text()
assert 'arith.addi' not in (work / '20-transform-block4-check1.out.mlir').read_text()
assert 'vector.contract' not in (work / '22-nvgpu-nvvm-block1-check2.out.mlir').read_text()
assert 'vector.transfer_read' not in (work / '22-nvgpu-nvvm-block1-check2.out.mlir').read_text()
assert 'unrealized_conversion_cast' not in (work / '22-nvgpu-nvvm-block2-check2.out.mlir').read_text()
translated_input = work / '22-nvgpu-nvvm-block2-check2.out.mlir'
command = [args.mlir_translate, str(translated_input), '--mlir-to-llvmir']
proc = subprocess.run(command, capture_output=True, text=True)
assert proc.returncode == 0, proc.stderr
assert '@llvm.nvvm.ldmatrix.sync.aligned.m8n8.x4.b16.p3' in proc.stdout
(work / '22-ldmatrix.ll').write_text(proc.stdout)
assert len([t + 8*q for t in range(8) for q in range(3) if t + 8*q < 19]) == 19
assert {t + 8*q for t in range(8) for q in range(3) if t + 8*q < 19} == set(range(19))
assert {(s,t) for s in range(4) for t in range(4) if s+1==t+2} == {(1,0),(2,1),(3,2)}
assert {s for s in range(4) for t in range(1,3) if s==t+1} == {2,3}
assert {x for base in range(4) for x in range(base,base+3)} == set(range(6))
assert (3*128+16) % 16 == 0
report = dict(mlir_checks=results, output_checks=len(expected), math_checks=14,
              llvm_translation=dict(command=shlex.join(command), status=proc.returncode),
              gpu_executed=False, output_directory=str(work))
(work / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(f'{len(results)} MLIR checks, {len(expected)} output checks, 14 mathematical checks passed.')
print(f'Report: {work / "report.json"}')
