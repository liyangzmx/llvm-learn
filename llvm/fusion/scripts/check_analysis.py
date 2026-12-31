#!/usr/bin/env python3
"""Recompute selected examples from chapters 25–39; optionally compile ch. 32–33 IR."""
import argparse
from collections import deque
from itertools import permutations, product
from pathlib import Path
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
PART = ROOT / "05-program-analysis"


def check_flow():
    # Check the successors as drawn in 25, the trace length, and each control edge.
    succ = dict(E="H", H="TX", T="PL", P="L", L="H", X="")
    pred = {x: {p for p in succ if x in succ[p]} for x in succ}
    trace = "E" + "".join("HTPL" if v > 0 else "HTL" for v in [3, -2, 0, 5]) + "HX"
    assert len(trace) == 17
    assert set(zip(trace, trace[1:])) == {(p,q) for p in succ for q in succ[p]}

    # Independent specification: d dominates every block made unreachable by removing d.
    dom = {x: set() for x in succ}
    for d in succ:
        seen, todo = set(), ["E"]
        while todo:
            x = todo.pop()
            if x != d and x not in seen:
                seen.add(x)
                todo.extend(succ[x])
        for x in set(succ) - seen:
            dom[x].add(d)

    curr = {x: set(succ) for x in succ}
    curr["E"] = {"E"}
    rows = []
    while True:
        rows.append(tuple("".join(k for k in succ if k in curr[x]) for x in succ))
        new = {x: {x} | set.intersection(*(curr[p] for p in pred[x]))
               for x in succ if x != "E"}
        new["E"] = {"E"}
        if new == curr:
            break
        curr = new
    assert curr == dom
    assert rows == [
        ("E", "EHTPLX", "EHTPLX", "EHTPLX", "EHTPLX", "EHTPLX"),
        ("E", "EH", "EHTPLX", "EHTPLX", "EHTPLX", "EHTPLX"),
        ("E", "EH", "EHT", "EHTPLX", "EHTPLX", "EHX"),
        ("E", "EH", "EHT", "EHTP", "EHTL", "EHX"),
    ]
    back = {(p, q) for p in succ for q in succ[p] if q in dom[p]}
    assert back == {("L", "H")}
    loop, todo = {"H", "L"}, ["L"]
    while todo:
        extra = pred[todo.pop()] - loop
        loop.update(extra)
        todo.extend(extra)
    assert loop == set("HTPL")
    df = {d: {y for y in succ if d not in dom[y] - {y}
              and any(d in dom[p] for p in pred[y])} for d in succ}
    assert df == dict(E=set(), H={"H"}, T={"H"}, P={"L"}, L={"H"}, X=set())

    def placements(defs):
        result, todo = set(), list(defs)
        while todo:
            fresh = df[todo.pop()] - result
            result.update(fresh)
            todo.extend(fresh)
        return result

    assert placements("EP") == set("HL") and placements("EL") == {"H"}
    print("CFG, dominators, natural loop and iterated dominance frontiers passed")


def check_lattice():
    # x is bit zero and y bit one. Test every comparable pair.
    f = lambda s: 1 | (2 if s & 1 else 0)
    for a, b in product(range(4), repeat=2):
        if a & b == a:
            assert f(a) & f(b) == f(a)
    assert [f(i) for i in range(4)] == [1, 3, 1, 3]

    # Read IN values in the order H L X. Use three bits in the order i n s.
    succ = dict(H="LX", L="H", X="")
    use, defs = dict(H=6, L=4, X=1), dict(H=0, L=4, X=0)

    def transfer(x, ins):
        out = 0
        for s in succ[x]:
            out |= ins[s]
        return use[x] | (out & ~defs[x])

    ins = dict.fromkeys(succ, 0)
    for expected in [(6,4,1), (7,6,1), (7,7,1), (7,7,1)]:
        ins = {x: transfer(x, ins) for x in succ}
        assert tuple(ins.values()) == expected

    for order in permutations(succ):
        q, trace, ins = deque(order), "", dict.fromkeys(succ, 0)
        while q:
            x = q.popleft()
            trace += x
            new = transfer(x, ins)
            if new != ins[x]:
                ins[x] = new
                q.extend(p for p in succ if x in succ[p] and p not in q)
        assert tuple(ins.values()) == (7, 7, 1)
        if order == tuple("HLX"):
            assert trace == "HLXHLH"
        if order == tuple("XHL"):
            assert trace == "XHLH"
    print("Powerset monotonicity, synchronous rows and all 6 worklist orders passed")


def check_region():
    # Compare statement-by-statement paths with the chapter 29 summary for all inputs.
    x, y = {1, 2, 3}, {4, 5}
    for mask in range(32):
        s = {d for d in x | y if mask & (1 << (d-1))}
        a = (s - x) | {2}
        b = (a - x) | {3}
        c = (a - y) | {5}
        assert b | c == (s - x) | {2, 3, 5}


def semi_example(edges):
    """Use the path definition of semidominators, without link/eval accelerations."""
    order, parent = [], {}

    def visit(u):
        order.append(u)
        for v in edges[u]:
            if v not in order:
                parent[v] = u
                visit(v)

    visit(0)
    if len(order) != len(edges):
        return None
    pred = {v: {p for p in order if v in edges[p]} for v in order}
    dfs_num = {v: n for n, v in enumerate(order)}
    semi, dom = {}, {0: {0}}
    for w in order[1:]:
        # Extend incoming paths backwards only through vertices numbered later than w.
        starts, todo = set(), list(pred[w])
        while todo:
            u = todo.pop()
            if u not in starts:
                starts.add(u)
                if dfs_num[u] > dfs_num[w]:
                    todo.extend(pred[u])
        semi[w] = min(starts, key=dfs_num.get)
        dom[w] = (dom[parent[w]] & dom[semi[w]]) | {w}

    # Independent fixed point, initialized to the universe except at entry.
    baseline = {v: set(order) if v else {0} for v in order}
    while True:
        old = baseline.copy()
        for v in order[1:]:
            baseline[v] = {v} | set.intersection(*(baseline[p] for p in pred[v]))
        if baseline == old:
            break
    assert dom == baseline
    return semi, dom


def check_semi():
    semi, dom = semi_example([[1,5],[2,4],[3],[4],[],[3]])
    assert semi == {1:0, 2:1, 3:0, 4:1, 5:0}
    assert dom[4] == {0,4} and dom[2] == {0,1,2}
    # All directed edge subsets without self-edges on four labelled vertices, including edges to entry.
    arcs = list(permutations(range(4), 2))
    count = 0
    for mask in range(1 << len(arcs)):
        edges = [[] for _ in range(4)]
        for n, (i, j) in enumerate(arcs):
            if mask & (1 << n):
                edges[i].append(j)
        if semi_example(edges) is not None:
            count += 1
    assert count == 2432
    print(f"32 regional inputs passed; Semi-NCA agrees on {count} reachable four-vertex CFGs")


def check_pre():
    # Chapter 35: one expression, no kills, a diamond in topological order.
    succ = dict(A="BC", B="D", C="D", D="")
    pred = {b: {p for p in succ if b in succ[p]} for b in succ}
    use = set("BD")
    ant, v_in, v_out, early, p_in, q, p_out = {}, {}, {}, {}, {}, {}, {}
    for b in reversed(succ):
        ant[b] = b in use or bool(succ[b]) and all(ant[t] for t in succ[b])
    for b in succ:
        v_in[b] = bool(pred[b]) and all(v_out[p] for p in pred[b])
        v_out[b] = ant[b] or v_in[b]
        early[b] = ant[b] and not v_in[b]
        p_in[b] = bool(pred[b]) and all(p_out[p] for p in pred[b])
        q[b] = early[b] or p_in[b]
        p_out[b] = q[b] and b not in use
    latest, w_in, w_out = {}, {}, {}
    for b in reversed(succ):
        latest[b] = q[b] and (b in use or not all(q[t] for t in succ[b]))
        w_out[b] = any(w_in[t] for t in succ[b])
        w_in[b] = (b in use or w_out[b]) and not latest[b]
    rows = [tuple(int(d[b]) for d in (ant, v_in, early, p_in, q, p_out, latest))
            for b in succ]
    assert rows == [(1,0,1,0,1,1,0), (1,1,0,1,1,0,1),
                    (1,1,0,1,1,1,1), (1,1,0,0,0,0,0)]
    assert {b for b in succ if latest[b] and w_out[b]} == set("BC")


def check_optimization():
    # Model integers mathematically first. Never execute undefined C arithmetic.
    hi, lo = 2**31 - 1, -(2**31)
    assert abs(lo) > hi and hi + abs(hi) > hi
    a, b, c = float(2**54), float(-(2**54)), 1.0
    assert (a + b) + c == 1 and a + (b + c) == 0

    # Chapter 35. Complete enumeration in a four-bit *unsigned* teaching model.
    for a, b, branch in product(range(16), range(16), [False, True]):
        p = (a+b) % 16
        q = (b+a) % 16
        assert ((p*q) + ((a+1) % 16+b)) % 16 == (p*p + (p+1)) % 16
        y = p*p % 16 if branch else 0
        before = (a+b+y) % 16
        if branch:
            temp = (a+b) % 16
            result = temp*temp % 16
        else:
            result = 0
            temp = (a+b) % 16
        assert before == (temp + result) % 16

    # Chapter 36. Constants are unique values supported by executable edges.
    k = 3 - 1
    feasible = {"A": k == 2, "B": k != 2}
    incoming = {"A": k+5, "B": 9}
    assert {v for block, v in incoming.items() if feasible[block]} == {7}
    assert {v+1 if v < 8 else 0 for v in incoming.values()} == {0, 8}

    # Chapter 37. Strength reduction, then order and remainder of an unroll by two.
    assert [4*i+8 for i in range(2,12,3)] == [16+12*k for k in range(4)]
    for n in range(64):
        i, visits = 0, []
        while n-i >= 2:
            visits.extend((i, i+1))
            i += 2
        if i < n:
            visits.append(i)
        assert visits == list(range(n))

    # Chapter 38. Compare the overlap predicate with explicit sets of byte indices.
    for p,q,m,n in product(range(8), range(8), range(1,9), range(1,9)):
        both = set(range(p,p+m)) & set(range(q,q+n))
        assert bool(both) == (p < q+n and q < p+m)

    # Chapter 39. Project a two-relation join; then iterate two recursive summaries.
    r = {(0,0), (1,1)}
    s = {(0,1), (1,0)}
    assert {(v,w) for v,o in r for t,w in s if o == t} == {(0,1),(1,0)}
    nodes = {2: (1,0), 3: (0,1), 4: (2,3)}
    assert {(v,o) for v,o in product([0,1], repeat=2) if nodes[nodes[4][v]][o]} == r
    f, g = set(), set()
    for step in range(1,4):
        old = f, g
        f, g = {"X"} | g, {"Y"} | f
        assert ((f,g) == old) == (step == 3)
    assert f == g == {"X","Y"}
    print("Numerical counterexamples, redundancy, constants, loops, byte ranges and summaries passed")


def chapter_ir():
    src = (PART / "32.md").read_text()
    (ir,) = re.findall(r"^```llvm\n(define i32 @sumPositiveSSA\([\s\S]+?^})\n```", src, re.M)
    return ir + "\n"


def check_opt(opt):
    """Match structural properties, allowing DFS sibling reordering."""
    version = subprocess.check_output([opt, "--version"], text=True)
    print(next(line.strip() for line in version.splitlines() if "version" in line))
    src = chapter_ir()

    def run(passes):
        return subprocess.run([opt, "-passes=" + passes, "-S", "-o", "-", "-"],
                              input=src, capture_output=True, text=True, check=True)

    analysis = run("verify,print<domtree>,print<loops>").stderr
    print(analysis, end="")
    parents, path = {}, []
    for depth, name in re.findall(r"^\s*\[(\d+)\] %([A-Z]) ", analysis, re.M):
        path = path[:int(depth)-1]
        parents[name] = path[-1] if path else None
        path.append(name)
    assert parents == dict(E=None, H="E", T="H", P="T", L="T", X="H")
    assert "%H<header><exiting>" in analysis and "%L<latch>" in analysis
    lcssa = run("loop-simplify,lcssa,verify").stdout
    assert "%s.lcssa = phi i32 [ %s, %H ]" in lcssa and "ret i32 %s.lcssa" in lcssa
    print(lcssa[lcssa.index("X:"):].strip())
    combined = run("simplifycfg,instcombine,verify").stdout
    assert "call i32 @llvm.smax.i32(i32 %v, i32 0)" in combined
    assert set(re.findall(r"^([A-Z]):", combined, re.M)) == set("EHTX")
    print(combined[combined.index("T:"):combined.index("X:")].strip())


def check_ir(cc):
    # Keep verification files local to the temporary directory.
    driver = r"""
#include <limits.h>
#include <stdio.h>
_Static_assert(sizeof(int)==4 && _Alignof(int)>=4, "32-bit int with align 4 required");
int sumPositive(int[], int);
int sumPositiveSSA(int[], int);
static int same(int a[], int n, int want) {
    return sumPositive(a,n)==want && sumPositiveSSA(a,n)==want;
}
int main(void) {
    int a[6], cases=0;
    if (!same(NULL,0,0) || !same((int[]){3,-2,0,5},4,8) ||
        !same((int[]){INT_MIN,0,INT_MAX},3,INT_MAX)) return 1;
    for (int n=0, end=1; n<=6; ++n,end*=5)
        for (int word=0; word<end; ++word) {
            int want=0, t=word;
            for (int i=0; i<n; ++i,t/=5) {
                a[i]=t%5-2;
                if (a[i]>0) want+=a[i];
            }
            if (!same(a,n,want)) return 2;
            ++cases;
        }
    printf("C and chapter 32 IR agree with oracle: %d enumerated + 3 fixed inputs\n",cases);
}
"""
    print(subprocess.check_output([cc, "--version"], text=True).splitlines()[0], flush=True)
    with tempfile.TemporaryDirectory() as folder:
        tmp = Path(folder)
        (tmp / "sum.ll").write_text(chapter_ir())
        (tmp / "driver.c").write_text(driver)
        for opt in ["-O0", "-O2"]:
            print(opt, flush=True)
            subprocess.run([cc, opt, "-Wno-override-module", ROOT / "examples/sum.c",
                            tmp / "driver.c", tmp / "sum.ll", "-o", tmp / "run"], check=True)
            subprocess.run([tmp / "run"], check=True)
            examples = ROOT / "examples/analysis"
            subprocess.run([cc, opt, "-Wno-override-module", examples / "last.c",
                            examples / "last.ll", examples / "check_last.c",
                            "-o", tmp / "last"], check=True)
            subprocess.run([tmp / "last"], check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--clang", help="clang driver capable of compiling opaque-pointer IR")
    parser.add_argument("--opt", help="LLVM 18.1.8 opt for chapter 32 and 34 IR experiments")
    args = parser.parse_args()
    if not __debug__:
        parser.error("Run Python without -O to keep the checks enabled")
    check_flow()
    check_lattice()
    check_region()
    check_semi()
    check_pre()
    check_optimization()
    if args.opt:
        check_opt(args.opt)
    if args.clang:
        check_ir(args.clang)
