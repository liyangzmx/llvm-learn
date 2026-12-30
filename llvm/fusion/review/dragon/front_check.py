"""Recompute the worked front-end examples from the actual Markdown tables."""
from argparse import ArgumentParser
from itertools import product
from pathlib import Path
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[2]
CH = {n: (ROOT / "02-front-end" / f"{n:02d}.md").read_text() for n in range(5, 15)}


def table(chapter, header):
    lines = CH[chapter].splitlines()
    start = next(i for i, s in enumerate(lines) if s.startswith("| " + header + " |"))
    rows = []
    for line in lines[start + 2:]:
        if not line.startswith("|"):
            break
        rows.append([cell.strip().strip("`") for cell in line[1:-1].split("|")])
    return rows


def grammar(chapter):
    result = {}
    block = CH[chapter].split("```text\n", 1)[1].split("```", 1)[0]
    for line in block.strip().splitlines():
        n, lhs, arrow, *rhs = line.split()
        assert arrow == "→"
        result[int(n)] = (lhs, [] if rhs == ["ε"] else rhs)
    return result


def first_of(seq, first):
    symbols = set()
    for symbol in seq:
        sym_first = first.get(symbol, {symbol})
        symbols.update(sym_first - {"ε"})
        if "ε" not in sym_first:
            break
    else:
        symbols.add("ε")
    return symbols


def fixed_point(rules, start):
    first = {a: set() for a, rhs in rules.values()}
    follow = {a: set() for a in first}
    follow[start].add("$")

    def size():
        return sum(len(v) for mapping in (first, follow) for v in mapping.values())

    while True:
        before = size()
        for a, rhs in rules.values():
            first[a].update(first_of(rhs, first))
            for i, b in enumerate(rhs):
                if b in follow:
                    tail = first_of(rhs[i + 1:], first)
                    follow[b].update(tail - {"ε"})
                    if "ε" in tail:
                        follow[b].update(follow[a])
        if size() == before:
            return first, follow


def check_tokens():
    code = CH[5].split("```c\n")[1].splitlines()[0]
    tokens = list(re.finditer(r"[A-Za-z_]\w*|\d+|\S", code))
    assert len(tokens) == 18
    for i, interval, word, *_ in table(5, "序号"):
        token = tokens[int(i) - 1]
        assert interval == f"[{token.start()},{token.end()})"
        assert token.group() == word
    assert tokens[11].span() == (20, 23)
    print("5: 18 tokens, 10 table spans and the second sum agree")


def check_thompson():
    eps = {1: [8], 8: [6, 9], 6: [2, 4], 3: [7], 5: [7], 7: [6, 9]}
    edges = {(0, "a"): 1, (2, "b"): 3, (4, "c"): 5}

    def closure(nodes):
        todo = list(nodes)
        while todo:
            for t in eps.get(todo.pop(), []):
                if t not in nodes:
                    nodes.add(t)
                    todo.append(t)
        return nodes

    data = table(8, "名称")
    sets = {name: set(map(int, re.findall(r"\d+", cell))) for name, cell, *_ in data}
    assert sets["A"] == {0}
    for name, _, a, b, c, accept in data:
        for x, nxt in zip("abc", (a, b, c)):
            dest = {edges[q, x] for q in sets[name] if (q, x) in edges}
            assert closure(dest) == sets[nxt]
        assert (accept == "是") == (9 in sets[name])
    assert len(sets) == 5
    print("8: 5 subsets, 15 transitions and accepting labels agree")


def check_ll():
    rules = grammar(11)
    first, follow = fixed_point(rules, "E")
    for a, f, g in table(11, "非终结符"):
        assert set(f.split()) == first[a] and set(g.split()) == follow[a]
    entries = {}
    for n, (a, rhs) in rules.items():
        select = first_of(rhs, first)
        if "ε" in select:
            select = select - {"ε"} | follow[a]
        for x in select:
            assert (a, x) not in entries
            entries[a, x] = n
    rows = table(11, "栈顶")
    assert len(rows) == 5
    for a, *cells in rows:
        assert cells == [str(entries.get((a, x), "—")) for x in "v(-*)$"]
    stack = ["E", "$"]
    text = "v-v*v$"
    trace = []
    while stack != ["$"]:
        trace.append((" ".join(stack), text))
        a = stack.pop(0)
        if a in first:
            stack = rules[entries[a, text[0]]][1] + stack
        else:
            assert text[0] == a
            text = text[1:]
    assert text == "$"
    trace.append(("$", "$"))
    # The prose combines several steps into one row.
    shown = [(s, t) for s, t, _ in table(11, "栈")]
    assert shown == [pair for pair in trace if pair in shown] and len(shown) == 14
    print("11: FIRST, FOLLOW, 30 LL cells, 14 stack snapshots agree")


def check_reductions():
    rules = grammar(12)
    derivation = table(12, "步")
    for prev, curr in zip(derivation, derivation[1:]):
        lhs, rhs = rules[int(curr[2])]
        seq = prev[1].split()
        i = max(i for i, s in enumerate(seq) if s in ("E", "T", "F"))
        assert seq[i] == lhs and seq[:i] + rhs + seq[i + 1:] == curr[1].split()
    stack = []
    text = "v-v*v$"
    reduced = []
    for s, t, action in table(12, "动作前的栈"):
        assert (" ".join(stack) or "空") == s and text == t
        if action.startswith("移进"):
            stack.append(text[0])
            text = text[1:]
        elif action == "接受":
            assert stack == ["E"] and text == "$"
        else:
            n = int(action[0])
            lhs, rhs = rules[n]
            assert stack[-len(rhs):] == rhs
            stack[-len(rhs):] = [lhs]
            reduced.append(n)
    assert reduced == [int(row[2]) for row in reversed(derivation[1:])]
    print("12: rightmost derivation and reverse reductions agree")


def check_slr():
    rules = grammar(13)
    _, follow = fixed_point(rules, "E'")

    def closure(kernel):
        items = set(kernel)
        todo = list(items)
        while todo:
            n, i = todo.pop()
            rhs = rules[n][1]
            if i < len(rhs):
                for k, (lhs, _) in rules.items():
                    if lhs == rhs[i] and (k, 0) not in items:
                        items.add((k, 0))
                        todo.append((k, 0))
        return items

    states = [closure({(0, 0)})]
    entries = {}
    for state, items in enumerate(states):
        for x in "ETv-*":
            dest = closure({(k, i + 1) for k, i in items
                            if rules[k][1][i:i + 1] == [x]})
            if dest:
                if dest not in states:
                    states.append(dest)
                entries[state, x] = ("" if x in "ET" else "s") + str(states.index(dest))
        for k, i in items:
            lhs, rhs = rules[k]
            if i == len(rhs):
                for x in follow[lhs]:
                    assert (state, x) not in entries
                    entries[state, x] = f"r{k}" if k else "接受"
    cells = table(13, "状态")
    assert len(cells) == len(states) == 8
    for n, *row in cells:
        assert row == [entries.get((int(n), x), "—") for x in "v-*$ET"]

    def parse(word):
        stack = ["0"]
        text = word + "$"
        trace = []
        while True:
            action = entries.get((int(stack[-1]), text[0]), "—")
            trace.append([" ".join(stack), text, action])
            if action in {"—", "接受"}:
                return action == "接受", trace
            if action.startswith("s"):
                stack.extend([text[0], action[1:]])
                text = text[1:]
            else:
                lhs, rhs = rules[int(action[1:])]
                del stack[-2 * len(rhs):]
                stack.extend([lhs, entries[int(stack[-1]), lhs]])

    assert parse("v-v*v")[1] == table(13, "栈")
    tested = 0
    for length in range(9):
        for xs in product("v-*", repeat=length):
            word = "".join(xs)
            assert parse(word)[0] == bool(re.fullmatch(r"v([-*]v)*", word))
            tested += 1
    print(f"13: 8 states, 48 SLR cells, trace and {tested} inputs agree")



def check_semantics(clang):
    def blocks(n, lang="c"):
        text = (ROOT / "03-semantics" / f"{n}.md").read_text()
        return re.findall(r"```" + lang + r"\n(.*?)```", text, re.S)

    # Only compile the ordinary, defined examples, not the scope counterexample.
    source = blocks(15)[0] + blocks(17)[0] + blocks(17)[2] + blocks(18)[0]
    source += """
int is_positive(int);
int main(void) {
    if (demo()!=9 || caller()!=11 || x!=2.0 || y!=2.5 || less!=0) return 1;
    for (int j=-100; j<=100; j++) if(is_positive(j)!=(j>0)) return 2;
    return 0;
}
"""
    ir = ("define i32 @is_positive(i32 %x){\n" + blocks(18, "llvm")[0]
          + "ret i32 %as_int\n}\n")
    print(subprocess.check_output([clang, "--version"], text=True).splitlines()[0])
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        (tmp / "file.c").write_text(source)
        (tmp / "pred.ll").write_text(ir)
        for opt in ("-O0", "-O2"):
            subprocess.run([clang, opt, "-std=c11", "-Wno-override-module",
                            "file.c", "pred.ll", "-o", "result"], cwd=tmp, check=True)
            subprocess.run([str(tmp / "result")], check=True)
            print(f"15, 17, 18: {opt} C examples and 201 signed comparisons agree")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Run with python3 without -O")
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--clang", help="optionally compile and run selected C and IR examples")
    options = parser.parse_args()
    check_tokens()
    check_thompson()
    check_ll()
    check_reductions()
    check_slr()
    if options.clang:
        check_semantics(options.clang)
