#!/usr/bin/env python3
"""Check local Markdown structure, links, chapter inventory and source preservation."""
from pathlib import Path
import argparse
import collections
import hashlib
import json
import re
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--report', type=Path, default=ROOT/'review/structure.json')
args = parser.parse_args()
errors = []
links = 0
mermaid = 0

def prose(text):
    result = []
    opened = None
    for i, line in enumerate(text.splitlines(), 1):
        m = re.match(r'^\s*(`{3,}|~{3,})(.*)$', line)
        if m:
            mark = m[1]
            if opened is None:
                opened = (mark[0], len(mark), i)
            elif mark[0] == opened[0] and len(mark) >= opened[1] and not m[2].strip():
                opened = None
            result.append('')
        else:
            result.append(line if opened is None else '')
    return '\n'.join(result), opened

def anchors(path):
    text, _ = prose(path.read_text())
    found = set(re.findall(r'<a\s+(?:id|name)=["\']([^"\']+)', text))
    seen = collections.Counter()
    for m in re.finditer(r'^#{1,6}\s+(.+?)\s*#*$', text, re.M):
        title = re.sub(r'[`*~]', '', m[1]).lower()
        slug = ''.join(c for c in title if c.isalnum() or c in '_- ')
        slug = slug.replace(' ', '-')
        count = seen[slug]; seen[slug] += 1
        found.add(slug + ('-' + str(count) if count else ''))
    return found

files = sorted(ROOT.rglob('*.md'))
chapters = sorted(ROOT.glob('part*/[0-9]*.md'))
if sorted(int(p.name[:2]) for p in chapters) != list(range(1,28)):
    errors.append('Expected exactly chapters 01..27')
for p in files:
    text = p.read_text()
    body, opened = prose(text)
    if opened: errors.append(f'{p.relative_to(ROOT)}:{opened[2]} unclosed fence')
    if len(re.findall(r'^# ', body, re.M)) != 1:
        errors.append(f'{p.relative_to(ROOT)} requires exactly one H1')
    mermaid += len(re.findall(r'^```mermaid\s*$', text, re.M))
    for m in re.finditer(r'\[[^\]\n]*\]\(([^)\n]+)\)', re.sub(r'`[^`\n]*`', '', body)):
        dest = m[1].strip().strip('<>')
        if re.match(r'^[a-zA-Z][\w+.-]*:', dest):continue
        target, _, anchor = dest.partition('#')
        target = unquote(re.sub(r':\d+$', '', target))
        q = (p.parent/target).resolve() if target else p
        links += 1
        if not q.exists():errors.append(f'{p.relative_to(ROOT)} broken link {dest}')
        elif anchor and q.suffix=='.md' and unquote(anchor) not in anchors(q):
            errors.append(f'{p.relative_to(ROOT)} missing anchor {dest}')
    refs = set(re.findall(r'\[\^([^\]]+)\](?!:)', body))
    defs = set(re.findall(r'^\[\^([^\]]+)\]:', body, re.M))
    for ref in refs-defs:errors.append(f'{p.relative_to(ROOT)} missing footnote {ref}')
    # Double backslashes do not continue a shell line.
    for match in re.finditer(r'^```(?:sh|bash|shell)\n(.*?)^```', text, re.M|re.S):
        if re.search(r'\\\\\s*$', match[1], re.M):errors.append(f'{p.relative_to(ROOT)} doubled shell continuation')
source_cases=[]
for item in json.loads((ROOT/'review/source-manifest.json').read_text())['files']:
    p=REPO/item['path']
    ok=p.exists() and hashlib.sha256(p.read_bytes()).hexdigest()==item['sha256']
    source_cases.append({'path':item['path'],'unchanged':ok})
    if not ok:errors.append(f'Source changed: {item["path"]}')
report={'documents':len(files),'chapters':len(chapters),'chapter_characters':sum(len(p.read_text()) for p in chapters),'local_links_checked':links,'mermaid_fences':mermaid,'sources':source_cases,'errors':errors,'passed':not errors,'scope':'Fence pairing, chapter inventory, local file and Markdown-anchor links, footnotes, shell continuations, source hashes; not semantic proof.'}
args.report.parent.mkdir(parents=True,exist_ok=True)
args.report.write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
print(json.dumps({k:v for k,v in report.items() if k!='sources'},ensure_ascii=False,indent=2))
raise SystemExit(bool(errors))
