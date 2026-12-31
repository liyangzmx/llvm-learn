"""Enumerate source figures (including HTML table cells) without touching source material."""
import sys
sys.dont_write_bytecode=True
from survey import file_for, routes, labels, names, root
from pathlib import Path
from collections import Counter
import re, os, hashlib, json, unicodedata
from urllib.parse import unquote

dest=root/'review'/'figures'
dest.mkdir(exist_ok=True)
rows=[]
def link(p):
    return unicodedata.normalize('NFC',os.path.relpath(p.resolve(),dest))
for b,plans in routes.items():
    doc=[f'# {names[b]} · 图表原位置','','[图表总账](README.md) · [分节去向](../coverage/'+labels[b]+'.md) · [校勘证据](../'+labels[b]+'/README.md)','',
         '按原文出现顺序登记。图像链接直接打开原文件，行号链接回到前后文。标题以图片类型、图号或邻近自动标注作检索提示，不能代替目视校读。','']
    for i,plan in enumerate(plans,1):
        f=file_for(b,i)
        if b=='码':f=f.parent/'origin'/f.name
        text=f.read_text()
        matches=list(re.finditer(r'!\[([^\]]*)\]\(([^) ]+)[^)]*\)|<img\b[^>]*\bsrc="([^"]+)"',text))
        doc+=[f'## [第 {i} 章]({link(f)}) · {len(matches)} 处','']
        if not matches:doc+=['正文未嵌入位图。',''];continue
        doc+=['| 原图 | 所在行 | 节号 | 来源标注 | 新书主题章 |','|---|---:|---|---|---|']
        sec=[(m.start(),int(m[1])) for m in re.finditer(fr'^#+\s*{i}\.(\d+)\s',text,re.M) if int(m[1])<=len(plan.split())]
        for j,m in enumerate(matches,1):
            n=text.count('\n',0,m.start())+1
            p=f.parent/unquote(m[2] or m[3])
            assert p.is_file(),p
            data=p.read_bytes()
            assert (data.startswith(b'\xff\xd8') and data.endswith(b'\xff\xd9')) or (data.startswith(b'\x89PNG') and b'IEND' in data[-16:]),p
            after=text[m.end():m.end()+220]
            k=max((v for pos,v in sec if pos < m.start()),default=0)
            targets=plan.split()[k-1] if k else '/'.join(sorted(set(plan.replace('/',' ').split()),key=int))
            summary=re.match(r'\s*<details>\s*<summary>([^<]+)',after)
            kind='表内插图' if m[3] else (m[1] or (summary[1] if summary else '未标类别'))
            kind=kind.replace('|','／').replace('[','〔').replace(']','〕')
            ident=f'{b}{i:02}-{j:03}'
            rows.append(dict(id=ident,b=b,ch=i,line=n,src=link(f),path=link(p),label=kind,sha256=hashlib.sha256(data).hexdigest()))
            sn=f'{i}.{k}' if k else '章内'
            doc.append(f'| [{ident}]({link(p)}) | [{n}]({link(f)}#L{n}) | {sn} | {kind} | {targets.replace("/", "、")} |')
        doc+=['']
    (dest/(labels[b]+'.md')).write_text('\n'.join(doc))
digest=Counter(x['sha256'] for x in rows)
lines=['# 三本书的图表总账','','[教材目录](../../README.md) · [教材插图](../../FIGURE-GUIDE.md) · [校勘记录](../README.md) · [转写图语法](mermaid.md) · [逐图校读](readback.md) · [逐项语义核查](audit/README.md)','','## 口径','','只统计 46 个正文原章中的位图引用。虎书和龙书取现有分章文件。CodeGen 顶层校订稿已替换大量位图，因此另取 origin 里的逐章转写，包含表格、分栏、续表和数学符号裁片。原书文件夹中的附件总数与章节引用数并不相同。','','| 材料 | 位图引用 | 其中 HTML 表内 | 不同内容的位图 |','|---|---:|---:|---:|']
for b in routes:
    sub=[x for x in rows if x['b']==b]
    lines+=[f'| [{names[b]}]({labels[b]}.md) | {len(sub)} | {sum(x["label"]=="表内插图" for x in sub)} | {len(set(x["sha256"] for x in sub))} |']
lines+=['',f'合计 {len(rows)} 处引用，按 SHA-256 去重后为 {len(digest)} 份。全量核对文件存在、JPEG 或 PNG 首尾标记。主题章列沿用对应原节的编排去向。重画与复核的证据另列。自动分类标签只用于回查，涉及箭头、数学关系或表格读数时须再按原图和定义判断。','',
'## 怎样取舍','','- 同一算法多次出现时，采用本书例子重画，把每条会影响结论的边落实到转移表、控制流或手算过程中。','- 表格尽量重排为可搜索的 Markdown。表中另嵌的图片也登记在内，避免只搜普通图片语法而漏掉调度表和迭代空间。','- 公式局部放大图用于辨读易混符号。改写后的公式由阅读者从前一步推到下一步，不以截图代替证明。','- 工具界面、源码行号和特定版本输出若没有独立教学信息，保留原始入口，不重复粘贴到教材。','','每项的复核深度请查[虎书](../tiger/README.md)、[龙书](../dragon/README.md)、[CodeGen](../llvm-codegen/README.md)。未列出具体证据的图片仍可能有图文差异。','']
(dest/'README.md').write_text('\n'.join(lines))
if len(sys.argv)>1:Path(sys.argv[1]).write_text(json.dumps(rows,ensure_ascii=False))
print('\n'.join(lines[9:15]))
