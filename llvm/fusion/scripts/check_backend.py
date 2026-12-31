#!/usr/bin/env python3
"""Recompute the teaching examples of chapters 40–50 and 55–59. No LLVM required."""
from itertools import permutations, product
from math import ceil
from pathlib import Path
import re
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
TEXT = {i: next(ROOT.glob(f"[0-9][0-9]-*/{i}.md")).read_text()
        for i in (*range(40, 51), *range(55, 60))}


def check_selection():
    # Compare the 32-bit machine with the mathematical view, including edge cases.
    for a in [[], [3, -2, 0, 5], [-2**31, 2**31 - 1], [0], [-1]]:
        raw = b"".join(x.to_bytes(4, 'little', signed=True) for x in a)
        s = 0
        for i in range(len(a)):
            v = int.from_bytes(raw[4*i:4*i+4], 'little', signed=True)
            if v > 0:
                s += v
        assert s == sum(max(x, 0) for x in a)
    assert (-2).to_bytes(4, "little", signed=True).hex(" ") in TEXT[40]
    # Enumerate the four disjoint coverings instead of computing DP costs.
    costs = dict(S=1, A=1, L=2, I=2, P=1, M=2, X=5)
    assert [sum(costs[k] for k in rule) for rule in ("SALP", "IP", "SAM", "X")] == [5,3,4,5]
    for x, y in product(range(256), repeat=2):
        assert ((x+y) & 255) == (x+y) % 256
    assert ((250+13) & 255) < 10 < (250+13)
    assert (0x1ffffffff+2) == 0x200000001


def check_scheduling():
    # Live values at every cut in the two arm64 instruction orders (43.5).
    uses = {3: [1], 5: [2], 6: [3,0,5], 7: [1], 8: [6,7], 9: [2],
            11: [8,6], 12: [8,9,11], "store": [12,2]}
    for order in ([3,5,6,7,8,9,11,12], [3,7,5,9,6,8,11,12]):
        live, counts = set(), [0]
        for dest in reversed([*order, "store"]):
            live.discard(dest)
            live.update(uses[dest])
            counts.append(len(live))
        assert live == {0,1,2}
        assert "、".join(map(str, reversed(counts))) in TEXT[43]
    # Every feasible single-issue schedule orders the five operations. For a fixed
    # order issue at the earliest legal time, including the load initiation interval.
    parents = dict(A='', B='A', C='', D='C', E='BD')
    def finish(order, c_latency=3, load_interval=1):
        ready, start, next_load = {}, 0, 0
        for op in order:
            pred = parents[op]
            if not all(x in ready for x in pred):
                return float("inf")
            start = max([start] + [ready[x] for x in pred])
            if op in 'AC':
                start = max(start, next_load)
                next_load = start + load_interval
            ready[op] = start + dict(A=3, C=c_latency).get(op, 1)
            start += 1
        return ready['E']
    assert finish("ABCDE") == 9 and finish("ACBDE") == 6
    for args, goal in [((3,1), 6), ((5,1), 7), ((3,2), 7)]:
        assert min(finish(p, *args) for p in permutations('ABCDE')) == goal


def coloring(nodes, edges, k):
    return sum(all(c[x] != c[y] for x, y in edges.split())
               for c in (dict(zip(nodes, assignment))
                         for assignment in product(range(k), repeat=len(nodes))))


def check_allocation():
    # Recover definition/live-out edges by backward liveness, ignoring fixed outputs.
    live, edges = set("xc"), set()
    for d, uses in [('x','t'), ('t','ab'), ('b',''), ('a',''), ('c','')]:
        edges.update(''.join(sorted((d, v))) for v in live - {d})
        live = (live - {d}) | set(uses)
    assert edges == {'ab','ac','bc','ct','cx'} and not live
    assert [coloring('abctx', ' '.join(edges), k) for k in (2,3)] == [0,24]
    assert [coloring('abcq','ab ac bc cq',k) for k in (2,3)] == [0,12]
    assert coloring('abqij', 'ab qj', 2) == 8
    assert coloring('pqrs', 'pq qr rs sp', 2) == 2
    assert coloring('pqr', 'pq qr rp', 2) == 0
    assert coloring('uvwz', 'uv vw wz', 2) == 2
    # Read the SVG actually linked by chapter 45; allow revisions of its layout.
    figure = re.search(r'!\[.*?\]\(([^)]+45-color\.svg)\)', TEXT[45]).group(1)
    xml = ElementTree.parse(ROOT / '07-code-generation' / figure)
    assert xml.getroot().tag.endswith('svg')
    # Counted colors distinguish R0 from R1. Separately check concrete bit patterns.
    assert ((6 + (7^2)) ^ 9) == 2
    assert (11 ^ ((2-3) % 2**32)) == 0xfffffff4
    for i,j,k in product((0,1,2,5,7,12,2**32-1),repeat=3):
        word = 2**32
        stack = (k-3) % word
        r0, r1 = (i+1) % word, j^2
        r0 = (r0+r1) % word
        r1 = stack
        assert r0 ^ r1 == (((i+1+(j^2)) % word) ^ ((k-3) % word))


def check_pbqp():
    choice = (0,1)
    u, left = [1,3], [[2,2],[1,4]]
    for r01, expected in [(1, [[5,4],[4,3]]), (8, [[5,9],[4,10]])]:
        right = [[2,r01],[1,4]]
        reduced = [[min(u[b]+left[a][b]+right[b][c] for b in choice)
                    for c in choice] for a in choice]
        assert reduced == expected, reduced
        for ua in product((-3,1,4),repeat=2):
            for uc in product((-2,0,5),repeat=2):
                true_min = min(ua[a]+u[b]+uc[c]+left[a][b]+right[b][c]
                               for a,b,c in product(choice,repeat=3))
                assert true_min == min(ua[a]+uc[c]+reduced[a][c]
                                       for a,c in product(choice,repeat=2))
    energy = lambda x,y: -3*x*y-x-y
    assert [energy(-1,-1), energy(1,-1), energy(1,1)] == [-1,3,-5]


def check_objects():
    # Decode the conditional branch from the raw otool data, not its printed target.
    dump = (ROOT / "examples/analysis/last.arm64.dump").read_text()
    words = [int(w, 16) for row in dump.splitlines()
             if re.match(r"^[0-9a-f]{16} ", row) for w in row.split()[1:]]
    assert len(words) == 16
    branch = words[0x2c // 4]
    assert branch & 0xff00001f == 0x5400000b and f"{branch:08x}" in TEXT[48]
    offset = (branch >> 5) & 0x7ffff
    if offset >= 1 << 18:
        offset -= 1 << 19
    target = 0x2c + 4 * offset
    assert target == 0x14
    # LDR Wt, [SP, #imm12 * 4] on each path. Verify opcode, base, destination and offset.
    for pc, register, disp in [(target, 8, 12), (0x34, 0, 4)]:
        assert words[pc // 4] == (0xb9400000 | (disp // 4) << 10 | 31 << 5 | register)
    assert (0x1054 - 0x1024) // 4 | 0x94000000 == 0x9400000c
    layout, cursor = [], 0
    for size, align in [(8,8), (8,8), (4,4), (8,8)]:
        cursor = ceil(cursor/align)*align
        layout.append(cursor)
        cursor += size
    assert layout == [0,8,16,24] and cursor == 32
    assert 4096-16+8 == 4088 and 4096-2*16 == 4064
    # Assemble the sample word as a bit string; decode each field independently.
    bits = int('0001'+'01'+'10'+'11'+'000000',2)
    assert bits == 0x16c0 and bits.to_bytes(2,'little').hex(" ") in TEXT[48]
    assert 14-(7+1) == 6 and 12*8 == 0x60
    assert (4-14).to_bytes(2,'little',signed=True).hex(" ") == 'f6 ff'
    assert sorted('ABABA#'[i:] for i in range(6)) == ['#','A#','ABA#','ABABA#','BA#','BABA#']
    p = 0x100c
    assert (0x1000+ceil(36/16)*16)-(p+4) == 0x20
    assert (0xff0-(p+4)).to_bytes(4,'little',signed=True).hex(" ") in TEXT[49]
    assert 0x400000+0x3000+0x2050-0x2000 == 0x403050
    assert 0x403300-0x403180 == 384


def misses(addresses, ways, groups):
    cache, count = [[] for _ in range(groups)], 0
    for addr in addresses:
        block = addr//16
        row = cache[block % groups]
        if block in row:
            row.remove(block)
        else:
            count += 1
        row.insert(0,block)
        del row[ways:]
    return count


def check_cache():
    assert [misses([0,128,0,x,128,0],2,8) for x in (256,272)] == [5,3]
    for chunk, expected in [(1,16), (4,16), (8,64)]:
        trace = [4*(8*i+j) for top in range(0,8,chunk) for j in range(8)
                 for i in range(top,top+chunk)]
        assert misses(trace,4,1) == expected


def check_software_pipeline():
    for n in range(65):
        units, done = set(), 0
        for i in range(n):
            load, maximum, add = 2*i, 2*i+3, 2*i+4
            assert load + 3 <= maximum <= add-1 and done <= add
            for port, time in [('L',load), ('A',maximum), ('A',add)]:
                assert (port,time) not in units
                units.add((port,time))
            done = add+2
        assert done == (2*n+4 if n else 0)


def check_loops():
    def run(order):
        matrix = [[1,2,3,4],[0,0,0,10],[0,0,0,20]]
        for i,j in order:
            matrix[i][j] = matrix[i-1][j+1]+1
        return matrix
    order = list(product(range(1,3),range(3)))
    diagonal = [(i,v-i) for v in range(1,5) for i in range(max(1,v-2),min(2,v)+1)]
    assert sorted(diagonal) == order and run(diagonal) == run(order)
    assert run(order)[2][:3] == [5,6,11]
    assert run(sorted(order,key=lambda p:p[1]))[2][0] == 1
    for n,b in product(range(1,10),range(1,7)):
        triples = [(i,j,k) for I,J,K in product(range(0,n,b),repeat=3)
                   for i in range(I,min(I+b,n))
                   for k in range(K,min(K+b,n))
                   for j in range(J,min(J+b,n))]
        assert sorted(triples) == list(product(range(n),repeat=3))
        assert all([k for i,j,k in triples if (i,j)==pos] == list(range(n))
                   for pos in product(range(n),repeat=2))
    for n in range(9):
        for a in product((-2,0,5), repeat=n):
            scalar = sum(x for x in a if x>0)
            end = n//4*4
            acc = [sum(max(0,x) for x in a[r:end:4]) for r in range(4)]
            assert sum(acc)+sum(max(0,x) for x in a[end:]) == scalar
            chunks = (a[r*n//3:(r+1)*n//3] for r in range(3))
            assert sum(sum(max(0,x) for x in block) for block in chunks) == scalar
    assert sum(x for x in [3,-2,0,5,4,7,-1,6,2,-9] if x>0) == 27
    assert 2_000_000//50 == 40_000


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Assertions must be enabled.")
    for check in [check_selection, check_scheduling, check_allocation, check_pbqp,
                  check_objects, check_cache, check_software_pipeline, check_loops]:
        check()
        print("PASS", check.__name__)
