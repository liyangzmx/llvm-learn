#!/usr/bin/env python3
"""Run bounded LLVM 18 tutorial experiments; never reconfigure/build LLVM."""
from pathlib import Path
import argparse
import hashlib
import json
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--bin-dir', type=Path, default=Path('/opt/llvm-project/build/bin'))
parser.add_argument('--output-dir', type=Path)
args = parser.parse_args()
out = args.output_dir or Path(tempfile.mkdtemp(prefix='mlir-fusion-'))
out.mkdir(parents=True, exist_ok=True)
results = []

def run(name, tool, arguments, expected=0, includes=(), excludes=(), numbers=None):
    command = [str(args.bin_dir / tool), *map(str, arguments)]
    proc = subprocess.run(command, capture_output=True, text=True, timeout=90)
    (out / (name + '.stdout')).write_text(proc.stdout)
    (out / (name + '.stderr')).write_text(proc.stderr)
    text = proc.stdout + proc.stderr
    checks = {'exit_status': proc.returncode == expected if expected == 0 else proc.returncode != 0}
    checks.update({'contains:' + x: x in text for x in includes})
    checks.update({'absent:' + x: x not in text for x in excludes})
    if numbers is not None:
        parsed = [float(x) for x in proc.stdout.split()]
        checks['numeric_stdout'] = parsed == numbers
    results.append({'name': name, 'command': command, 'returncode': proc.returncode,
                    'checks': checks, 'passed': all(checks.values()),
                    'stdout_sha256': hashlib.sha256(proc.stdout.encode()).hexdigest(),
                    'stderr_sha256': hashlib.sha256(proc.stderr.encode()).hexdigest()})
    print(name, 'PASS' if all(checks.values()) else 'FAIL')
    return proc

ex = ROOT / 'examples'
run('version', 'mlir-opt', ['--version'], includes=['18.1.8'])
run('toy-raw', 'toyc-ch6', [ex/'transpose.toy', '-emit=mlir'], includes=['toy.generic_call', 'toy.transpose'])
run('toy-opt', 'toyc-ch6', [ex/'transpose.toy', '-emit=mlir', '-opt'], includes=['tensor<3x2xf64>', 'toy.print'], excludes=['toy.generic_call'])
run('toy-affine', 'toyc-ch6', [ex/'transpose.toy', '-emit=mlir-affine'], includes=['affine.for', 'memref.alloc'], excludes=['toy.transpose'])
run('toy-llvm-dialect', 'toyc-ch6', [ex/'transpose.toy', '-emit=mlir-llvm'], includes=['llvm.func', 'llvm.call'], excludes=['toy.print'])
run('toy-llvm-ir', 'toyc-ch6', [ex/'transpose.toy', '-emit=llvm'], includes=['define void @main', '@printf'])
run('toy-jit', 'toyc-ch6', [ex/'transpose.toy', '-emit=jit'], numbers=[1,4,2,5,3,6,1,2,3,4,5,6])
run('struct-opt', 'toyc-ch7', [ex/'struct-transpose.toy', '-emit=mlir', '-opt'], includes=['toy.print', 'tensor<3x2xf64>'], excludes=['toy.struct_access', 'toy.struct_constant'])
run('struct-jit', 'toyc-ch7', [ex/'struct-transpose.toy', '-emit=jit'], numbers=[1,16,4,25,9,36])
run('struct-fields-jit', 'toyc-ch7', [ex/'struct-fields.toy', '-emit=jit'], numbers=[1,2,3,4,5,6,7,8,9,10,11,12,7,40,16,55,27,72])
p = run('shared-rewrite', 'toyc-ch3', [ex/'03-shared-transpose.mlir', '-emit=mlir', '-opt'], includes=['toy.transpose', 'toy.print'])
results[-1]['checks']['one_transpose_two_prints'] = p.stderr.count('toy.transpose') == 1 and p.stderr.count('toy.print') == 2
results[-1]['passed'] = all(results[-1]['checks'].values())
run('reshape-front-end', 'toyc-ch6', [ex/'05-live-reshape.toy', '-emit=mlir'], includes=['toy.reshape'])
run('reshape-lowering-rejected', 'toyc-ch6', [ex/'05-live-reshape.toy', '-emit=mlir-affine'], expected=1, includes=['failed to legalize operation', 'toy.reshape'])
run('invalid-shape-initially-accepted', 'mlir-opt', [ex/'invalid-shape.mlir'])
run('invalid-shape-linalg-rejected', 'mlir-opt', [ex/'invalid-shape.mlir', '--pass-pipeline=builtin.module(func.func(tosa-to-linalg-named))'], expected=1, includes=['error:', 'linalg.batch_matmul'])
run('tosa-to-linalg', 'mlir-opt', [ex/'tosa-matmul.mlir', '--pass-pipeline=builtin.module(func.func(tosa-to-linalg-named))'], includes=['linalg.fill', 'linalg.batch_matmul'], excludes=['tosa.matmul'])
run('matmul-bufferized', 'mlir-opt', [ex/'matmul.mlir', '--one-shot-bufferize=bufferize-function-boundaries'], includes=['memref', 'linalg.matmul'], excludes=['tensor<'])
run('matmul-loops', 'mlir-opt', [ex/'matmul.mlir', '--one-shot-bufferize=bufferize-function-boundaries', '--convert-linalg-to-loops'], includes=['scf.for', 'memref.load', 'memref.store'], excludes=['linalg.matmul'])
stage = out/'matmul-llvm.mlir'
run('matmul-llvm', 'mlir-opt', [ex/'matmul.mlir', '--one-shot-bufferize=bufferize-function-boundaries', '--convert-linalg-to-loops', '--lower-affine', '--convert-scf-to-cf', '--expand-strided-metadata', '--finalize-memref-to-llvm', '--convert-arith-to-llvm', '--convert-func-to-llvm', '--reconcile-unrealized-casts', '-o', stage])
llvm_ir = out/'matmul.ll'
run('matmul-translation', 'mlir-translate', [stage, '--mlir-to-llvmir', '-o', llvm_ir])
run('matmul-llvm-verifier', 'opt', [llvm_ir, '-passes=verify', '-disable-output'])
report = {'scope': 'Toy JIT numeric results; shared-use rewrite; expected failures; community MLIR pipeline parsing, conversion, translation, LLVM verification. No GPU, Triton or IREE runtime execution; matmul numerical execution not claimed.',
          'log_directory': str(out), 'cases': results, 'passed': all(x['passed'] for x in results)}
(out/'results.json').write_text(json.dumps(report, indent=2, ensure_ascii=False)+'\n')
print('REPORT', out/'results.json')
raise SystemExit(0 if report['passed'] else 1)
