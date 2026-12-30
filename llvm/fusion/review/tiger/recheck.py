#!/usr/bin/env python3
"""Recompute Tiger ch. 10 using the edges and use/def sets in figure 10-1."""
from pathlib import Path

TIGER = Path(__file__).resolve().parents[3] / "TigerBook-Chinese"
source = next(TIGER.glob("01-*/第10章*.md")).read_text().splitlines()
successors = {1: {2}, 2: {3}, 3: {4}, 4: {5}, 5: {2, 6}, 6: set()}
uses = {1: "", 2: "a", 3: "bc", 4: "b", 5: "a", 6: "c"}
defs = {1: "a", 2: "b", 3: "c", 4: "a", 5: "", 6: ""}


def parse(first, last):
    rows = {}
    for line in source[first - 1:last]:
        n, use, define, *cells = [word.strip() for word in line.strip("|").split("|")]
        n = int(n)
        assert use == uses[n] and define == defs[n]
        rows[n] = cells
    return rows


def solve(backwards):
    before = {n: "" for n in successors}
    after = before.copy()
    values = {n: [] for n in successors}
    for _ in range(32):
        old = (before.copy(), after.copy())
        for n in (range(6, 0, -1) if backwards else range(1, 7)):
            for column in ("oi" if backwards else "io"):
                if column == "i":
                    facts = set(uses[n]) | (set(after[n]) - set(defs[n]))
                    before[n] = "".join(sorted(facts))
                    values[n].append(before[n])
                else:
                    facts = set().union(*(set(before[m]) for m in successors[n]))
                    after[n] = "".join(sorted(facts))
                    values[n].append(after[n])
        if old == (before, after):
            return values
    raise AssertionError("Unexpected convergence failure")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Checks require Python without -O")
    forward = solve(False)
    reverse = solve(True)
    table1 = parse(170, 175)
    table2 = parse(188, 193)
    assert all(len(r) == 14 for r in forward.values()) and forward == table1
    assert all(len(r) == 6 for r in reverse.values())
    assert all(len(r) == 5 and r[:4] == reverse[n][:4] for n, r in table2.items())
    mismatch = [n for n in sorted(table2) if table2[n][4] != reverse[n][4]]
    assert mismatch == [1, 2, 4]
    print("Table 10-1: 84/84 cells match. Table 10-2: first 24/24 cells match.")
    print("Table 10-2: sixth cell absent on all rows. Last out disagrees on", mismatch)
    print("n | out1 in1 | out2 in2 | out3 in3")
    for n in sorted(reverse, reverse=True):
        print(n, *[s or "-" for s in reverse[n]])
