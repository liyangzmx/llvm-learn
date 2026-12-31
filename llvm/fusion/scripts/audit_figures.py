"""Validate the manual comparison of source images and publish the review indexes."""
import argparse
from collections import Counter
from functools import lru_cache
from html import escape, unescape
import json
import os
from pathlib import Path
import re
import unicodedata
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'review/figures/audit'
WEB = ROOT.parent / 'fusion-html'
BOOKS = {'龙': ('dragon', '龙书', 479), '虎': ('tiger', '虎书', 182),
         '码': ('llvm-codegen', 'LLVM CodeGen', 358)}
KINDS = ('图', '表', '公式', '代码', '界面', '裁片')
LEVELS = ('交互', '图解', '转写', '部分', '缺口', '取舍', '待核')
CHAPTERS = {p.stem: p for p in ROOT.glob('[0-9][0-9]-*/[0-9][0-9].md')}


def require(ok, problem):
    if not ok:
        raise ValueError(problem)


def relative(path):
    return unicodedata.normalize('NFC', os.path.relpath(path, OUT))


def originals():
    """Read the original indexes, checking the image on each cited line."""
    result = {}
    for prefix, (slug, _, total) in BOOKS.items():
        items = (OUT.parent / (slug + '.md')).read_text().splitlines()
        previous = None
        for line in items:
            if not line.startswith('| ['):
                continue
            match = re.match(r'^\| \[(.*?)\]\((.*?)\) \| \[(\d+)\]\((.*?)#L(\d+)\) \| ', line)
            require(match, line)
            key, image, n, source, anchor = match.groups()
            path = (OUT.parent / source).resolve()
            if path != previous:
                body = path.read_text().splitlines()
                previous = path
            img = (OUT.parent / image).resolve()
            require(key.startswith(prefix) and key not in result, key)
            require(n == anchor and img.is_file() and
                    img.name in unquote(body[int(n)-1]), key + ' 原图或行号失效')
            result[key] = [relative(img), relative(path) + '#L' + n]
        require(sum(k.startswith(prefix) for k in result) == total, slug + ' 原图计数变化')
    return result


@lru_cache(None)
def page(ch):
    return (WEB / (ch + '.html')).read_text()


@lru_cache(None)
def evidence(ref):
    """One reference has a GitHub destination and an offline reading destination."""
    ch = ref.lstrip('@').split('-')[0].split('.')[0].zfill(2)
    require(ch in CHAPTERS, ref)
    chapter = CHAPTERS[ch]
    md = relative(chapter)
    web = relative(WEB / (ch + '.html'))
    body = page(ch)
    if ref.startswith('@'):
        key = ref[1:]
        demo = 'demo' + key[2:]
        require((WEB / 'assets/demos' / (key + '.js')).is_file()
                and f'id="{demo}" class="demo" data-script="{key}"' in body, ref)
        return ['演示 ' + key, web + '#play' + key[2:], web + '#play' + key[2:]]
    if '-' in ref:
        svg = ROOT / 'assets' / (ref + '.svg')
        require(svg.is_file() and f'assets/images/{ref}.svg' in body, ref)
        title = unescape(re.search(r'<title[^>]*>(.*?)</title>', svg.read_text())[1])
        if '-walk-' in ref:
            key = ref.replace('-walk-', '-')
            require(f'data-watch="{key}"' in body, ref)
            return ['逐步图 ' + title, relative(svg), web + '#play-' + key]
        return ['图 ' + title, relative(svg), relative(svg)]
    if '.' in ref:
        section = ref.lstrip('0')
        lines = chapter.read_text().splitlines()
        n = next((i for i, l in enumerate(lines, 1) if l.startswith('## ' + section + ' ')), None)
        marker = re.search(r'<section id="([^"]+)" data-label="' + re.escape(section) + r' ', body)
        require(n and marker, ref + ' 小节不存在')
        return ['§' + section, md + '#L' + str(n), web + '#' + marker[1]]
    return ['第 ' + str(int(ch)) + ' 章', md, web]


def records(images, figures_only=False):
    rows = {}
    for file in sorted((OUT / 'data').glob('*.tsv')):
        tables = file.name.endswith('-tables.tsv')
        if figures_only and tables:
            continue
        for n, line in enumerate(file.read_text().splitlines(), 1):
            fields = line.split('\t')
            require(len(fields) == 6, f'{file}:{n} 应有六列')
            key, kind, level, refs, meaning, check = fields
            require(key in images and key not in rows, key + ' 重复或不存在')
            require(kind in KINDS and tables == (kind == '表'), key + ' 类别或分文件错误')
            require(level in LEVELS and meaning.strip() and check.strip(), key)
            require(all(v == v.strip() for v in fields), key + ' 字段边界有空白')
            links = refs.split(',') if refs != '-' else []
            require(links or level in ('缺口', '待核', '取舍'), key + ' 缺少证据')
            require(len(set(links)) == len(links), key + ' 重复引用')
            for ref in links:
                try:
                    evidence(ref)
                except ValueError as e:
                    raise ValueError(f'{key} {e}') from e
            if level == '交互':
                require(any(x.startswith('@') or '-walk-' in x for x in links), key + ' 缺演示')
            if level == '图解':
                require(any('-' in x and not x.startswith('@') for x in links), key + ' 缺图')
            rows[key] = [key, kind, level, links, meaning, check, *images[key]]
    missing = [k for k in images if k not in rows]
    tables = missing if figures_only else [k for k, row in rows.items() if row[1] == '表']
    require(Counter(k[0] for k in tables) == {'龙': 70, '虎': 15, '码': 70},
            '表项数量与逐书核查结果不符')
    require(figures_only or not missing, f'缺 {len(missing)} 项 {missing[:10]}')
    return [rows[k] for k in images if k in rows], missing


def md(text):
    text = escape(text, quote=False)
    for c in "|$*[]_`":
        text = text.replace(c, f'&#{ord(c)};')
    return text


def report(title, rows):
    lines = ['# ' + title, '', '[核查总览](README.md) · [本地对照页](index.html)', '',
             '点编号看原图，点行号看原文。逐步图的链接打开完整 SVG，放映入口在本地对照页。', '']
    previous = None
    for key, kind, level, links, meaning, check, img, src in rows:
        if previous != key[:3]:
            if previous:
                lines.append('')
            previous = key[:3]
            lines += [f'## {BOOKS[key[0]][1]} 第 {int(key[1:3])} 章', '',
                      '| 原图与原文 | 类别 | 判定 | 原图表达的关系 | 对照结果 | 《指南》证据 |',
                      '|---|---|---|---|---|---|']
        targets = '、'.join(f'[{md(evidence(k)[0])}]({evidence(k)[1]})' for k in links)
        lines.append(f'| [{key}]({img}) [L{src.split("#L")[-1]}]({src}) | {kind} | {level} '
                     f'| {md(meaning)} | {md(check)} | {targets or "—"} |')
    return '\n'.join(lines) + '\n'


def distribution(groups):
    lines = ['| 范围 | 引用 | ' + ' | '.join(LEVELS) + ' |', '|---|' + '---:|' * (len(LEVELS) + 1)]
    for name, items in groups:
        counts = Counter(r[2] for r in items)
        lines.append(f'| {name} | {len(items)} | ' + ' | '.join(str(counts[s]) for s in LEVELS) + ' |')
    return lines


def publish(rows, missing):
    counts = Counter(r[1] for r in rows)
    summary = f'已核 {len(rows):,} 处引用，其中原理图 {counts["图"]} 处'
    if missing:
        summary += f'。余下 {len(missing)} 处表项单列，待下一阶段核查。'
    else:
        summary += f'、表项 {counts["表"]} 处。'
    groups = {b: [r for r in rows if r[0][0] == b] for b in BOOKS}
    documents = {BOOKS[b][0] + '.md': report(BOOKS[b][1] + ' · 逐项核查', items)
                 for b, items in groups.items()}
    investigate = [r for r in rows if r[2] in ('缺口', '待核')]
    documents['follow-up.md'] = report('需要补讲或查原版的项目', investigate)
    lines = ['# 三本书的原图语义核查', '',
             '[原图总账](../README.md) · [离线对照页](index.html) · [缺口与待核清单](follow-up.md) · [教材插图](../../../FIGURE-GUIDE.md) · [从一条指令读到 LLVM 源码](llvm.md)', '',
             summary + '先核原理图和其他非表材料，再核表项。点书名查看逐项记录。下载仓库后用浏览器打开同目录的 index.html，'
             '可按来源、类别和判定筛选，点原图放大，点证据读正文或播放演示。GitHub 直接阅读下方的分书清单即可。', '',
             '## 按原书查', '']
    lines += distribution([(f'[{BOOKS[b][1]}]({BOOKS[b][0]}.md)', items) for b, items in groups.items()]
                          + [('合计', rows)])
    lines += ['', '## 按实际内容查', '']
    lines += distribution([(kind, [r for r in rows if r[1] == kind]) for kind in KINDS if counts[kind]])
    for kind in ('图', '表'):
        if counts[kind]:
            lines += ['', '### ' + ('原理图' if kind == '图' else '表项') + '分书统计', '']
            lines += distribution([(BOOKS[b][1], [r for r in items if r[1] == kind])
                                   for b, items in groups.items()])
    if not missing:
        lines += ['', '## 图与表放在一起复算', '',
                  '- **一个不该消失的定义。** [码03-020 与 021](llvm-codegen.md#llvm-codegen-第-3-章) 中，B 只改 i、j，定义 a 的 s3 仍然有效，原表首轮少写了一项。可以对读校订稿中的[到达定值](../../../../inside-llvm-codegen/inside-llvm-codegen-ch3.md#L530)、[先用后定义](../../../../inside-llvm-codegen/inside-llvm-codegen-ch3.md#L470)和[常量传播](../../../../inside-llvm-codegen/inside-llvm-codegen-ch3.md#L622)。',
                  '- **一条被颜色藏起来的依赖。** [龙10-024](dragon.md#龙书-第-10-章) 的资源格近白。把例 10.22 和龙10-029 至 034 的六次试排放在一起，才看出 c 要占第一种资源。重画时应加标记，不能单靠底色。',
                  '- **一条方向容易读反的公式。** [码08-079](llvm-codegen.md#llvm-codegen-第-8-章) 的最晚调度时间仍对前驱取最大。沿一条依赖边倒推，后继给出上界。要同时满足所有后继，需在这些上界中取最小，见[校订稿](../../../../inside-llvm-codegen/inside-llvm-codegen-ch8.md#L884)和[第 56 章](../../../10-advanced-optimization/56.md)。',
                  '- **一次换版本后的复算。** [码10-068](llvm-codegen.md#llvm-codegen-第-10-章) 中 Fast、Basic、Greedy、PBQP 的静态指令数分别为 73、58、60、58。[第 46 章](../../../07-code-generation/46.md#让数字回到分配过程) 的 LLVM 18.1.8 实验得到 67、53、56、53。两组结果都保留在核查记录中，静态条数不能单独说明运行速度。']
    lines += ['', '## 判定口径', '',
              '- 单位是原文中的一处位图引用。图含关系图、状态图、布局和流程等。表按承载的数据分类，含续表、表内单元格和调度快照。公式、代码、工具界面和零碎裁片另计。完整的文本表格不属于这份位图清单。',
              '- 逐项看图与上下文，再检查《指南》是否保留决定结果的边、顺序、数值关系、约束或反例。允许改用更小的例子和另一套符号。证据可以散布在几章。原图有疑点时以对照栏为准。',
              '- **交互**可在逐步图或独立演示中跟随关键关系。**图解**有对应的静态图。**转写**用正文、公式、代码或表格足以复核核心关系。每项只计一种，按能支撑结论的证据选择。',
              '- **部分**保留了相关知识，但仍少一些步骤或条件，即使附有演示也不计入交互。**缺口**建议补讲。**取舍**有明确理由略去。**待核**仍需其他版本或更清晰的原图佐证。',
              '- 同一张新图可能解释多处原图，一处原图也可能需要多份证据。数字不能当作新增 SVG 数、复刻率、表格逐格转录率或全书知识点覆盖率。', '',
              '## 复核和维护', '',
              '人工判断存放在 [data](data) 的 UTF-8 文件。每行六列，以制表符分开，依次为原图编号、类别、判定、证据、原图语义、对照说明。表项文件以 -tables.tsv 结尾。'
              '证据用英文逗号分开，允许章号、小节号、SVG 文件名去掉扩展名、以 @ 开头的演示标识，无对应入口时记作短横线。', '',
              '在 llvm/fusion 运行 ' + '`python3 scripts/audit_figures.py' + (' --figures-only' if missing else '') +
              '` 生成清单。追加 `--check` 只校验原图、来源、编号、证据与生成结果。脚本不替代语义判断。', '']
    documents['README.md'] = '\n'.join(lines)
    refs = {k: [evidence(k)[0], evidence(k)[2]] for row in rows for k in row[3]}
    data = dict(books={k: v[1] for k, v in BOOKS.items()}, kinds=KINDS,
                levels=LEVELS, refs=refs, summary=summary)

    def encode(value):
        return json.dumps(value, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')

    # Keep individual records on separate lines for reviewable changes.
    encoded = encode(data)[:-1] + ',"rows":[\n' + ',\n'.join(map(encode, rows)) + '\n]}'
    template = Path(__file__).with_name('audit.template.html').read_text()
    documents['index.html'] = template.replace('__AUDIT__', encoded)
    return documents


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--figures-only', action='store_true', help='Publish just the non-table audit')
    args = parser.parse_args()
    rows, missing = records(originals(), args.figures_only)
    for file, content in publish(rows, missing).items():
        path = OUT / file
        if args.check:
            require(path.is_file() and path.read_text() == content, f'请重新生成 {file}')
        else:
            path.write_text(content)
    print(f'{len(rows)} records, {len(missing)} remaining', dict(Counter(r[2] for r in rows)))


if __name__ == '__main__':
    main()
