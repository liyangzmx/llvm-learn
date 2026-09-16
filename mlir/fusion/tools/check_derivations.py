#!/usr/bin/env python3
"""Finite-example cross-checks, not proofs of arbitrary compiler transforms."""
import collections
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
cases=[]
def check(name, condition):
    cases.append({'name':name,'passed':bool(condition)})

# Chapter 23: broadcast maps and sparse traversal.
for shape_a,shape_b,result in [((2,3),(3,),(2,3)),((4,1,3),(2,3),(4,2,3))]:
    n=max(len(shape_a),len(shape_b));a=(1,)*(n-len(shape_a))+shape_a;b=(1,)*(n-len(shape_b))+shape_b
    check('broadcast '+str((shape_a,shape_b)),all(x==y or x==1 or y==1 for x,y in zip(a,b)) and tuple(max(x,y) for x,y in zip(a,b))==result)
check('reject broadcast 2x3 and 2',not (3==2 or 3==1 or 2==1))
check('quantized 1.0',.25*(7-3)==1.0)
rows=[0,1,3];cols=[1,0,2];values=[5,7,9];x=[2,3,4]
csr=[sum(values[p]*x[cols[p]] for p in range(rows[i],rows[i+1])) for i in range(2)]
check('CSR matvec',csr==[15,50])
# Chapter 25: independent enumeration of thread coordinates against inverse map.
seen={}
for w in range(2):
 for tr in range(8):
  for tc in range(4):
   for er in range(2):
    for ec in range(2):
     coord=(2*tr+er,8*w+2*tc+ec)
     owner=32*w+4*tr+tc
     check('blocked inverse '+str(coord),owner==32*(coord[1]//8)+4*(coord[0]//2)+(coord[1]%8)//2)
     seen[coord]=(owner,er,ec)
check('blocked full coverage',len(seen)==256 and set(seen)=={(i,j) for i in range(16) for j in range(16)})
check('thread 6 holds (3,5)',seen[(3,5)]==(6,1,1))
check('thread 49 holds (8,10)',seen[(8,10)]==(49,0,0))
for n in range(2,10):
 schedule=[(0,0),(0,1),(1,0)]
 for i in range(n-2):schedule.extend([(0,i+2),(1,i+1),(2,i)])
 schedule.extend([(1,n-1),(2,n-2),(2,n-1)])
 expected={(s,i) for s in range(3) for i in range(n)}
 check('pipeline coverage N='+str(n),set(schedule)==expected and len(schedule)==3*n)
 positions={op:i for i,op in enumerate(schedule)}
 check('pipeline local dependencies N='+str(n),all(positions[(0,i)]<positions[(1,i)]<positions[(2,i)] for i in range(n)))
check('shared padded bytes',16*(1+1)*4==128)
# Chapter 26: each original matrix multiply contribution occurs once.
points=[]
for gm in range(2):
 for gn in range(2):
  for wm in range(2):
   for wn in range(2):
    for em in range(2):
     for en in range(2):
      for q in range(3):
       for r in range(2):points.append((4*gm+2*wm+em,4*gn+2*wn+en,2*q+r))
check('three-level matmul coverage',len(points)==len(set(points))==8*8*6 and set(points)=={(i,j,k) for i in range(8) for j in range(8) for k in range(6)})
for lb,ub,step,p in [(2,20,2,3),(3,15,3,2)]:
 distributed=[i for proc in range(p) for i in range(lb+proc*step,ub,p*step)]
 check('cyclic '+str((lb,ub,step,p)),sorted(distributed)==list(range(lb,ub,step)))
report={'checks':len(cases),'passed':all(x['passed'] for x in cases),'cases':cases,'scope':'Finite integer/index examples, selected shape and quantization arithmetic. Does not prove compiler implementations or GPU execution.'}
(ROOT/'review/derivations.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(report['checks'],'derivation checks; passed=',report['passed'])
raise SystemExit(not report['passed'])
