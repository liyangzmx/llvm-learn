"""Compile the chapter 5 scanner and vary only the chunk boundaries."""
import os
from pathlib import Path
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
TOKEN = re.compile(rb'[A-Za-z_][A-Za-z_0-9]*|[0-9]+|>=|==|.', re.S)
PUNCT = {b'>=': 'GE', b'>': 'GT', b'==': 'EQ', b'=': 'ASSIGN',
         b'(': 'LPAREN', b')': 'RPAREN', b';': 'SEMI', b'if': 'IF'}


def reference(text):
    for m in TOKEN.finditer(text):
        w = m.group()
        if w in (b' ', b'\n', b'\t'):
            continue
        kind = PUNCT.get(w)
        if kind is None:
            if w[:1].isalpha() or w[:1] == b'_':
                kind = 'ID'
            elif w.isdigit():
                kind = 'INT_LITERAL'
            else:
                kind = 'BAD'
        yield f'{kind} [{m.start()},{m.end()})'
    yield f'END [{len(text)},{len(text)})'


def splits(text):
    if not text:
        yield []
        yield [b'', b'']
        return
    for mask in range(1 << (len(text) - 1)):
        cuts = [0] + [i for i in range(1, len(text)) if mask & (1 << (i - 1))]
        yield [text[b:e] for b, e in zip(cuts, cuts[1:] + [len(text)])]
    yield [b'', text[:1], b'', text[1:], b'']


def main():
    with tempfile.TemporaryDirectory() as tmp:
        scan = Path(tmp) / 'scan'
        subprocess.run([os.getenv('CC', 'cc'), '-std=c11', '-O2', '-Wall', '-Wextra',
                        '-pedantic', str(ROOT / 'examples/scan.c'), '-o', str(scan)], check=True)
        count = 0
        for text in [b'', b'ab@cd', b'ifx==12;', b'if(i>=0)', b'>', b'===',
                     b'\t\n ', b'i==if', b'_a9>3', b'if@if1', b'1a@@b', b'==>=']:
            expected = list(reference(text))
            for chunks in splits(text):
                actual = subprocess.check_output([scan, *chunks], timeout=5).decode().splitlines()
                if actual != expected:
                    raise AssertionError((chunks, actual, expected))
                count += 1
        print(f'{count} chunk layouts matched the reference.')


if __name__ == '__main__':
    main()
