"""Recompute small examples in chapters 19-24 and 51-54, independently of layout."""
import argparse
from pathlib import Path
import re
from subprocess import run
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]

def snippet(n, marker):
    # New teaching examples may precede the one under test.
    chapter = next(ROOT.glob(f'[0-9]*-*/{n:02d}.md'))
    blocks = re.findall(r'^\x60{3}c\n(.*?)^\x60{3}', chapter.read_text(), re.M | re.S)
    matches = [body for body in blocks if marker in body]
    if len(matches) != 1:
        raise ValueError(f'{chapter.name}: expected one C block containing {marker!r}')
    return matches[0]


def try_c(cc):
    parts = [
        snippet(22, 'struct Item { char tag;'),
        snippet(23, 'int triangular(int n) {'),
        snippet(24, 'static Adder make_adder('),
        snippet(52, 'static int call_score('),
        snippet(53, 'static int apply1('),
    ]
    parts.append(r'''
#include <assert.h>
#include <stddef.h>
#include <stdio.h>
int main(void) {
    printf("size %zu, fields %zu %zu %zu\n",sizeof(struct Item),
           offsetof(struct Item,tag),offsetof(struct Item,value),offsetof(struct Item,count));
    assert(sizeof(struct Item)==12 && offsetof(struct Item, value)==4 &&
           offsetof(struct Item, count)==8);
    for (int i=0;i<=100;++i) assert(triangular(i)==i*(i+1)/2);
    Adder a=make_adder(7), b=make_adder(99);
    assert(apply(a,2)==9 && apply(b,2)==101);
    Shape s={&normal,3};
    Disk d={{&round_ops,3},5};
    assert(call_score(&s)==3 && call_score(&d.base)==15);
    Closure f=make(3,4);
    assert(apply1(f,5)==23);
}
''')
    with TemporaryDirectory() as folder:
        src=Path(folder)/'models.c'
        exe=Path(folder)/'models'
        src.write_text('\n'.join(parts))
        for flag in ['-O0','-O2']:
            run([cc,'-std=c11',flag,'-Wall','-Wextra','-Werror',src,'-o',exe],check=True)
            run([exe],check=True)

def backpatch():
    for bound in range(5):
        a=[3,-2,0,5][:bound]
        for i in range(bound+1):
            for force in [0,1]:
                pc=0
                visited=[]
                while pc!=8:
                    visited.append(pc)
                    if pc==0: pc=2 if i<bound else 1
                    elif pc==2: v=a[i]; pc=3
                    elif pc==3: pc=7 if v>0 else 4
                    elif pc in (1,4): pc=5
                    elif pc==5: pc=7 if force else 6
                    else: pc=8
                assert (7 in visited)==bool((i<bound and a[i]>0) or force)
                assert (2 in visited)==(i<bound)

def copying():
    edges={'A':'BC','B':'D','C':'D','D':'','U':'V','V':'U'}
    sizes=dict(A=24,B=16,C=16,D=8)
    todo=['A']; forwarding={'A':0}
    free=24
    rewritten={}
    while todo:
        p=todo.pop(0)
        for q in edges[p]:
            if q not in forwarding:
                forwarding[q]=free
                free+=sizes[q]
                todo.append(q)
            rewritten[p,q]=forwarding[q]
    assert forwarding=={'A':0,'B':24,'C':40,'D':56} and free==64
    assert rewritten['B','D']==rewritten['C','D']==56

if __name__=='__main__':
    if not __debug__: raise RuntimeError('Run without -O')
    parser=argparse.ArgumentParser()
    parser.add_argument('--cc',help='C11 driver, using the layout assumed by chapter 22')
    args=parser.parse_args()
    backpatch()
    copying()
    for x in [-2**31,-1,0,1,2**31-1]:
        assert (x & ~(x>>31))==max(x,0)
    for i in range(2):
        for j in range(3):
            for k in range(4):
                assert ((i*3+j)*4+k)==12*i+4*j+k
    if args.cc: try_c(args.cc)
    print('Short circuit, row-major addressing, forwarding and sign mask passed')
