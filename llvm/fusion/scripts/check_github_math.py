"""Compare saved TeX with the TeX GitHub passes to MathJax, in document order."""
import argparse
from collections import defaultdict
from html import unescape
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import quote


def get_html(path, args):
    if args.html_dir:
        return (args.html_dir / (path.replace("/", "_") + ".html")).read_text()
    # Read the already published file. Do not upload local Markdown to an API.
    endpoint = (f"repos/{args.repo}/contents/llvm/fusion/{quote(path)}"
                f"?ref={quote(args.ref, safe='')}")
    return subprocess.check_output(
        ["gh", "api", "-H", "Accept: application/vnd.github.html+json", endpoint],
        text=True, timeout=50)


def formulas(body):
    for tag, tex in re.findall(r"<math-renderer ([^>]*)>(.*?)</math-renderer>", body, re.S):
        display = "js-display-math" in tag
        fence = "$$" if display else "$"
        tex = unescape(tex.strip())
        if not (tex.startswith(fence) and tex.endswith(fence)):
            raise ValueError(f"unexpected GitHub math delimiters in {tex[:70]}")
        yield tex[len(fence):-len(fence)].strip(), display


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("book", type=Path, help="JSON written by check_book.py")
    parser.add_argument("--repo", default="liyangzmx/llvm-learn")
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--ref", help="published Git commit or branch to read with gh")
    source.add_argument("--html-dir", type=Path, help="cached GitHub HTML files")
    args = parser.parse_args()
    expected = defaultdict(list)
    for path, line, tex, display in json.loads(args.book.read_text())["math"]:
        expected[path].append((line, tex, display))
    if not expected:
        raise SystemExit("No formulas found")
    total = 0
    errors = []
    for path, rows in expected.items():
        actual = list(formulas(get_html(path, args)))
        if len(rows) != len(actual):
            errors.append(f"{path}: GitHub found {len(actual)} expressions, expected {len(rows)}")
            continue
        for (line, tex, display), got in zip(rows, actual):
            if got != (tex, display):
                errors.append(f"{path}:{line}: expected {tex!r}, received {got!r}")
            else:
                total += 1
    print(f"GitHub math: {total}/{sum(map(len, expected.values()))} unchanged in {len(expected)} files")
    if errors:
        raise SystemExit("\n".join(errors[:15]))


if __name__ == "__main__":
    main()
