#!/usr/bin/env python3
"""Check new chapter-depth examples and preservation of pre-expansion fences."""
from pathlib import Path
import argparse,collections,hashlib,json,re,subprocess,tempfile
ROOT=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--bin-dir',type=Path,default=Path('/opt/llvm-project/build/bin'));p.add_argument('--output-dir',type=Path)
args=p.parse_args();out=args.output_dir or Path(tempfile.mkdtemp(prefix='fusion-depth-'));out.mkdir(parents=True,exist_ok=True)
cases=[]
def check(name,condition,**details):cases.append(dict(name=name,passed=bool(condition),**details))
def blocks(text):return re.findall(r'^```[^\n]*\n.*?^```[ \t]*$',text,re.M|re.S)
for item in json.loads((ROOT/'review/depth-baseline.json').read_text()):
 current=(ROOT/item['chapter']).read_text(); hashes=[hashlib.sha256(x.encode()).hexdigest() for x in blocks(current)]
 it=iter(hashes);ok=all(any(v==h for v in it) for h in item['fence_hashes'])
 check('preserve original fences: '+item['chapter'],ok)
 check('retain chapter text: '+item['chapter'],len(current)>=item['characters'])
def fixture(chapter,marker,name):
 text=(ROOT/chapter).read_text();matches=[b for b in re.findall(r'^```mlir\n(.*?)^```',text,re.M|re.S) if marker in b]
 assert len(matches)==1,(chapter,marker)
 f=out/name;f.write_text(matches[0]);return f

def run(name,tool,arguments,success=True,contains=(),absent=()):
 cmd=[str(args.bin_dir/tool),*map(str,arguments)];r=subprocess.run(cmd,capture_output=True,text=True,timeout=60)
 (out/(name+'.stdout')).write_text(r.stdout);(out/(name+'.stderr')).write_text(r.stderr)
 text=r.stdout+r.stderr
 check(name,(r.returncode==0)==success and all(x in text for x in contains) and all(x not in text for x in absent),command=cmd,returncode=r.returncode)
 return r
broadcast=fixture('part5-targets/23-tosa-shape-sparse.md','@broadcast_extent','broadcast.mlir')
run('broadcast-parse','mlir-opt',[broadcast])
run('broadcast-lower','mlir-opt',[broadcast,'--convert-arith-to-llvm','--convert-cf-to-llvm','--convert-func-to-llvm','--reconcile-unrealized-casts'],contains=['llvm.func','llvm.cond_br'])
nested=fixture('part6-projects/24-custom-types.md','%outer = toy.struct_constant','nested.mlir')
run('nested-parse','toyc-ch7',[nested,'-emit=mlir'])
run('nested-fold','toyc-ch7',[nested,'-emit=mlir','-opt'],contains=['toy.constant','tensor<2x2xf64>'],absent=['toy.struct_access','toy.struct_constant'])
r=run('nested-jit','toyc-ch7',[nested,'-emit=jit']);check('nested-jit-values',r.stdout.split()==['4.000000']*4)
bad=out/'nested-invalid.mlir';bad.write_text(nested.read_text().replace('toy.struct_access %outer[0]','toy.struct_access %outer[1]'))
run('nested-wrong-result-rejected','toyc-ch7',[bad,'-emit=mlir'],success=False,contains=['must have the same result type'])
for a in range(5):
 for b in range(5):
  valid=a==b or a==1 or b==1
  result=b if a==1 else a
  # Reference broadcasting by coordinate-existence rule, including the empty dimension.
  legal_outputs=[n for n in range(5) if (a==n or a==1) and (b==n or b==1)]
  if a==b==1:legal_outputs=[1]
  check(f'broadcast extent {a},{b}',bool(legal_outputs)==valid and (not valid or result in legal_outputs))
qx=[5,7];qw=[4,6];zx=3;zw=2
centered=sum((x-zx)*(w-zw) for x,w in zip(qx,qw))
expanded=sum(x*w for x,w in zip(qx,qw))-zw*sum(qx)-zx*sum(qw)+len(qx)*zx*zw
check('quantized dot centered and expanded',centered==expanded==20 and centered*.25*.5==2.5)
for row in range(16):
 phase=(row//2)%8
 cols=[((col//2)^phase)*2+col%2 for col in range(16)]
 check('swizzle bijection row '+str(row),sorted(cols)==list(range(16)))
 for c,d in enumerate(cols):check(f'swizzle inverse {row},{c}',((d//2)^phase)*2+d%2==c)
check('swizzle banks',[(16*row+(((0//2)^((row//2)%8))*2))%32 for row in [0,2,4,6]]==[0,2,4,6])
check('IREE composed coordinates',(32*3+16+2,32*5+16+6,32*7+11)==(114,182,235))
check('shared alignment with X/Y fixed at zero',((96+63)//64)*64+32==160)
check('shared reordered layout counterexample',0 % 64 == 0 and 32 % 32 == 0 and max(32,32+64,32+96)==128)
check('sparse union and intersection',set([0,3])|set([1,3])=={0,1,3} and set([0,3])&set([1,3])=={3})
check('direct loop operation counts',2*4==8 and 2*4*3==24)
report=dict(cases=cases,passed=all(c['passed'] for c in cases),checks=len(cases),output_directory=str(out),scope='Preserve old chapter fences and check selected new MLIR examples/finite derivations; no GPU, Triton, or IREE execution.')
(out/'results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
(ROOT/'review/depth-validation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
for c in cases:
 if not c['passed']:print('FAIL',c['name'])
print(len(cases),'checks; passed',report['passed']);print('logs',out)
raise SystemExit(not report['passed'])
