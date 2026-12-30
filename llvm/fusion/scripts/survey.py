"""Read-only source scan. Regenerate the survey, not the editorial notes."""
from pathlib import Path
import re, json, hashlib, unicodedata, sys
from urllib.parse import unquote

root=Path(__file__).resolve().parents[1]
out=root/'review'/'coverage'
# Destinations in original section order. A slash means split treatment.
routes={
'虎': ['2 2 15','5 6 7 7 8','9 10/11 12/13 13 14','16 15','17 17 18 18','23/24 23/47','19/20 20/21/22/24 17/23','20 21/25','41 40/41 42','26/27/29 44','45 45 44/45 45 41/43','2/23/48','51 51 51 51 51 51 51','52 52 52 52 52 52 52','53 24/53 53 39 53 53 53','54 54 54 54','25 27 35/36 29 38','30 37 37 37 37/58','32/33 30 36 38 30 33 53','56 56 43/55','55 55 55 57 57 51/55'],
'龙': ['1/2 2/3 4 4/34 4/59 17/18','3 9 16 10 10/16 5 17 19','5 5 6 7 8 7 8 8 8','9 9 9 10/11 12 13 13 13/14 13/14','16 16 16 16 16','15/20 20/32 17/22 21/22 18 21 21 21 23','22/23 23 24 51 51 51 51 51','40 40 22/40 25 35 40 48 44/45 41 41/43 41','34/35/36/37 26/27 28/29 36 35 31 29 37','43 43/38 43 43/56 56','55/57 55/57 57 57 55 57 58 58 56 57 57','39 39 39 38 39 38/39 39'],
'码':['2/4 2/59 3 3','19 25 32/33','28 26/29 27 29','30 30/33 30','31 31/37','41/42 42 42','41/42 42 42 42','43 43 43 43 43 43 43 43 43 56 43','48 33/36 47 47 36 43/58 37 35 37 48','44/46 33/44/46 46 46 46 46 45 46','47 48 43/48 48 48','48 48/49','40/59 59']}
names={'虎':'虎书','龙':'龙书','码':'LLVM CodeGen'}
labels={'虎':'tiger','龙':'dragon','码':'llvm-codegen'}
def file_for(b,i):
    if b=='虎': return next((root.parent/'TigerBook-Chinese').glob(f'0[12]*/第{i}章-*.md'))
    if b=='龙': return root.parent/f'compiler-loong/origin/compiler-loong-ch{i}.md'
    return root.parent/f'inside-llvm-codegen/inside-llvm-codegen-ch{i}.md'
def plain(s):
    return s.translate(str.maketrans('|<>[]','／〈〉〔〕',chr(96)+'$'))
def textlines(t):
    fence=None
    for i,l in enumerate(t.splitlines(),1):
        if not fence:
            m=re.match(r'^\s*(\x60{3,}|~{3,})',l)
            if m: fence=m[1]
            else: yield i,re.sub(r'\x60[^\x60]*\x60','',l)
        elif l.strip().startswith(fence): fence=None
    if fence: print('Unclosed fence near',i)
def scan():
    records=[]; warnings=[]; math=[]
    for b,chapters in routes.items():
        toc=[f'# {names[b]} · 分节去向','', '[回到索引](README.md) · [校读证据](../'+labels[b]+'/README.md)','',
             '源节按文件内的数字标题定位，括号中为起始行。去向表示讨论这一问题的章节，可能仅提炼原理。总结、书目不重复登记。','']
        for i,plan in enumerate(chapters,1):
            f=file_for(b,i); p=unicodedata.normalize("NFC",f.relative_to(root.parent).as_posix())
            t=f.read_text(); lines=list(textlines(t)); targets=plan.split()
            key=f'{b}{i:02}'; src=f'../../../{p}'
            headings={}
            for num,l in lines:
                m=re.match(r'^#+\s*'+str(i)+r'\.(\d+)\s+(.+)',l)
                if m and int(m[1])<=len(targets): headings.setdefault(int(m[1]),(num,m[2]))
                if re.search(r'�|□{2,}|[\x00-\x08\x0e-\x1f]|\bNFS\b|FSEQ|1 0 \^ \{\*\}',l):
                    warnings.append((key,num,'字形或词形',src))
            pics=re.findall(r'!\[[^\]]*\]\(([^) ]+)',t)
            for path in pics:
                if '://' not in path and not (f.parent/unquote(path)).exists():
                    warnings.append((key,t[:t.index(path)].count('\n')+1,'图片缺失',src))
            formulas=0; block=None
            for n,l in lines:
                if l.strip()=='$$':
                    if block is None: block=(n,[])
                    else:
                        math.append([key,block[0],' '.join(block[1]),True]); formulas+=1; block=None
                elif block is not None: block[1].append(l)
                else:
                    for m in re.finditer(r'(?<!\\)(\${1,2})((?:\\.|[^$\\\n])+?)\1',l):
                        math.append([key,n,m[2],len(m[1])==2]); formulas+=1
            if block is not None: warnings.append((key,block[0],'检查块公式分隔符',src))
            toc += [f'## [{names[b]}第 {i} 章]({src})','','| 原节与定位 | 新书章号 | 取舍 |','|---|---|---|']
            for j,dest in enumerate(targets,1):
                ln,title=headings.get(j,(1,'整章统读'))
                if j not in headings and len(targets)>1: print('missing',b,i,j)
                title=plain(title)
                how='跨章展开' if '/' in dest else '主题合讲'
                if (b=='码' and (i in [1,6,13] or re.search('实现|算法|调度器|分析流程',title))) or 'Tiger' in title:
                    how='取模型与约束，暂缓源码'
                row=f'{i}.{j} ' if j in headings else ''
                toc.append(f'| [{row}{title}]({src}#L{ln})（{ln}） | {dest.replace("/", "、")} | {how} |')
            toc.append('')
            records.append(dict(id=key,path=p,sha256=hashlib.sha256(f.read_bytes()).hexdigest(),lines=len(t.splitlines()),figures=len(pics),math=formulas,sections=len(headings)))
        (out/(labels[b]+'.md')).write_text('\n'.join(toc))
    (out/'manifest.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n')
    log=['# 原书机械检查清单','','[来源索引](README.md) · [输入指纹与统计](manifest.json)','','行数含空白。图数是行内图片引用次数。公式按围栏外同行美元符及独占行双美元符抽取，包含单字母，也可能漏掉被 OCR 拆散的表达式。仅用于定位，不据此判断语义。','','| 章 | 行 | 图 | 公式候选 | 有编号的一级小节 |','|---|---:|---:|---:|---:|']
    for d in records: log.append('| [{id}](../../../{path}) | {lines} | {figures} | {math} | {sections} |'.format(**d))
    log+=['','## 可疑位置','','启发式规则检查替代字符、控制符、成串方框、少数已知 OCR 词形和本地行内图片。结果可能包含正常记号。','']
    for k,n,msg,src in warnings: log.append(f'- [{k} 第 {n} 行]({src}#L{n})　{msg}')
    if not warnings: log+=['上述规则未命中。']
    (out/'scan.md').write_text('\n'.join(log)+'\n')
    if len(sys.argv)>1: Path(sys.argv[1]).write_text(json.dumps(math,ensure_ascii=False))
    print({k:sum(r[k] for r in records) for k in ['lines','figures','math','sections']},len(warnings))
if __name__=='__main__': scan()
