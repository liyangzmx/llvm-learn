"""Small reproducible checks for the chapter notes. Reads the source, writes nothing."""
import hashlib
import itertools
import json
from pathlib import Path

root = Path(__file__).resolve().parents[3] / "compiler-loong"
entries = json.loads((root / "review/validation.json").read_text())["chapters"]
if not __debug__:
    raise RuntimeError("Use python3 without -O to run these checks.")
assert [row["chapter"] for row in entries] == list(range(1, 13))
for row in entries:
    src = root / "origin" / f"compiler-loong-ch{row['chapter']}.md"
    assert hashlib.sha256(src.read_bytes()).hexdigest() == row["reviewed_sha256"], src
print("12 reviewed chapter hashes agree")

# 3: test the four DFA states of chapter 7 independently of the NFA.
transition = {"A": "BA", "B": "BC", "C": "BD", "D": "BA"}
cases = 0
for n in range(11):
    for xs in itertools.product("ab", repeat=n):
        active, dfa = {0}, "A"
        for x in xs:
            active = {0} | {q + 1 for q in active if q < 3 and "abb"[q] == x}
            dfa = transition[dfa]["ab".index(x)]
            assert active == {0, "ABCD".index(dfa)}
        assert (dfa == "D") == "".join(xs).endswith("abb")
        cases += 1
print("NFA/DFA/suffix agree on", cases, "words")

# 9: the first trip has index 1; zero trips leave d unchanged.
for b, c0 in itertools.product(range(-5, 6), repeat=2):
    c = c0
    for i in range(1, 21):
        d = b + c
        c += 1
        assert (c, d) == (c0 + i, b + c0 + i - 1)
print("B3: 2420 exit pairs agree")

# 11: preserve exactly the order of pairs with read/write or write/write conflicts.
def original(m, n):
    return [(i, j) for i in range(m + 1) for j in range(i, i + n + 1)]


def swapped(m, n, corrected=True):
    return [(i, j) for j in range(m + n + 1)
            for i in range(max(0, j - n if corrected else j), min(m, j) + 1)]


for m, n in itertools.product(range(9), repeat=2):
    old, new = original(m, n), swapped(m, n)
    assert sorted(old) == sorted(new)
    pos = {p: index for index, p in enumerate(new)}
    for p, q in itertools.combinations(old, 2):
        if abs((p[1] - p[0]) - (q[1] - q[0])) <= 1:
            assert pos[p] < pos[q]
assert set(original(1, 1)) - set(swapped(1, 1, False)) == {(0, 1), (1, 2)}
print("11-51: 81 domains and conflicting pairs agree; printed bound loses 2 points at (1,1)")
