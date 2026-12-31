"""Check the textbook without changing it. Optionally dump math for render_math.cjs."""
import re,sys,json,hashlib
from pathlib import Path
import xml.etree.ElementTree as ET
from urllib.parse import unquote

root=Path(__file__).resolve().parents[1]
mds=sorted(root.rglob('*.md'))
chapters=sorted(root.glob('[0-9][0-9]-*/[0-9][0-9].md'))
assert [int(c.stem) for c in chapters]==list(range(1,60))
manifest=json.loads((root/'review/coverage/manifest.json').read_text())
assert len(manifest)==46
for item in manifest:
    path=root.parent/item['path']
    assert hashlib.sha256(path.read_bytes()).hexdigest()==item['sha256'],path
errors=[]; refs=set(); math=[]; graphs=[]
count=0; tables=0; answers=0; exercises=0
readme=(root/'README.md').read_text()
for f in mds:
    rel=str(f.relative_to(root))
    s=f.read_text()
    def issue(n,msg): errors.append(f'{rel}:{n} {msg}')
    if f in chapters:
        ch=int(f.stem)
        if not re.match(fr'# 第 {ch} 章　.+\n',s): issue(1,'chapter title')
        if f']({rel})' not in readme: issue(1,'missing from contents')
        # Each chapter ends with a numbered exercise list and one folded key.
        before, _, key = s.partition('<details>')
        questions = before.rsplit('\n## ', 1)[-1]
        solutions = key.partition('</summary>')[2].partition('</details>')[0]
        numbers = [str(i) for i in range(1, 11)]
        for kind, section in [('questions', questions), ('answers', solutions)]:
            found = re.findall(r'^(\d+)\. ', section, re.M)
            if found != numbers: issue(1, f'{kind} expected 1 through 10, found {found}')
        if s.count('<details>') != 1: issue(1,'expected one solution section')
        exercises += len(re.findall(r'^\d+\. ', questions, re.M))
        if s.count('[全书目录]')!=2:issue(1,'navigation')
        for i in (ch-2,ch):
            if 0<=i<len(chapters) and s.count('](../'+str(chapters[i].relative_to(root))+')')<2: issue(1,'adjacent chapter')
        answers+=s.count('<details>')
    if s.count('<details>')!=s.count('</details>') or s.count('<summary>')!=s.count('</summary>'): issue(1,'details')
    fence=None; eq=None; width=0
    for n,line in enumerate(s.splitlines(),1):
        if fence:
            if line.strip().startswith(fence):
                if kind=='mermaid':graphs.append((rel,start,'\n'.join(block)))
                if kind=='math':math.append((rel,start,'\n'.join(block),True))
                fence=None
            else:block.append(line)
            continue
        m=re.match(r'^\s*(\x60{3,}|~{3,})(\S*)',line)
        if m: fence,kind=m.groups();block=[];start=n;continue
        if line.strip()=='$$':
            if eq is None:eq=[]; first=n
            else: math.append((rel,first,'\n'.join(eq),True)); eq=None
            continue
        if eq is not None:eq.append(line);continue
        if line.startswith('|') and line.endswith('|'):
            size=len(re.findall(r'(?<!\\)\|',line))-1
            if not width:width=size;tables+=1
            if size!=width:issue(n,f'table {size} vs {width}')
        else:width=0
        # GitHub protects TeX punctuation with $`...`$. Match before stripping code.
        plain=re.sub(r'\$\x60([^\x60]+)\x60\$|\x60[^\x60]*\x60',
                     lambda m:'$'+m[1]+'$' if m[1] else '',line)
        if '\x60' in plain: issue(n,'inline code')
        for link in re.finditer(r'\]\(([^)\s]+)\)',plain):
            url=link.group(1)
            if '://' in url or url.startswith('#'): continue
            path=(f.parent/unquote(url.split('#')[0])).resolve()
            count+=1
            refs.add(path)
            if not path.exists(): issue(n,'missing '+url)
            if '#L' in url and url.rsplit('#L',1)[1].isdigit():
                if path.exists() and int(url.rsplit('#L',1)[1])>len(path.read_text().splitlines()):issue(n,'line anchor')
        def note(m):
            math.append((rel,n,m[2],len(m[1])==2))
            return ''
        rest=re.sub(r'(?<!\\)(\${1,2})((?:\\.|[^$\\\n])+?)\1',note,plain)
        if re.search(r'(?<!\\)\$',rest):issue(n,'unmatched dollar')
    if fence or eq is not None:issue(n,'open fence or formula')
# GitHub escapes angle brackets again inside inline math and appends a
# backslash after a TeX line break at the end of a physical Markdown line.
for rel,n,tex,display in math:
    if not display and re.search('[<>]',tex):
        errors.append(f'{rel}:{n} use TeX lt or gt in inline math')
    if display and any(row.endswith('\\\\') for row in tex.splitlines()):
        errors.append(f'{rel}:{n} keep the next TeX row on the same physical line')
svgs=sorted((root/'assets').glob('*.svg'))
for svg in svgs:
    tree=ET.parse(svg).getroot()
    assert tree.attrib['role']=='img' and 'viewBox' in tree.attrib
    assert [e.attrib['id'] for e in tree[:2]]==tree.attrib['aria-labelledby'].split()
    if svg.resolve() not in refs: errors.append('unused '+svg.name)
if len(sys.argv)>1:
    Path(sys.argv[1]).write_text(json.dumps(dict(math=math,graphs=graphs),ensure_ascii=False))
print(f'{len(chapters)} chapters, {answers} solution sections, {exercises} questions, {len(mds)} Markdown files, {tables} tables, {count} local references, {len(svgs)} SVG, {len(graphs)} Mermaid, {len(math)} math, {len(errors)} issues')
if errors:
    print('\n'.join(errors[:60]))
    sys.exit(1)
