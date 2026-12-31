"""Regenerate the Markdown index and printable HTML viewer from the same SVG files."""
from html import escape
from pathlib import Path
import xml.etree.ElementTree as ET
import re
root=Path(__file__).resolve().parents[1]
chapters=sorted(root.glob('[0-9][0-9]-*/[0-9][0-9].md'))
files=chapters+[root/'examples/README.md']
lines=['# 插图索引与绘图约定','','[全书目录](README.md) · [离线图册与打印](figures.html) · [原图与裁片总账](review/figures/README.md) · [图文差异](review/figures/readback.md) · [验证方法](review/VALIDATION.md)','',
'## 怎样读一张图','',
'先看图下的标记约定，再找入口。自动机图的双圈表示可以接受，控制流图的箭头表示可走的边，支配树的连线表示支配关系。不要把三种图的线读成同一种关系。打开下列图名可放大查看 SVG。章号返回讲解、数据表和练习。','',
'可以先走三条短路线。','',
'- **形状相同的名字。** 看 [词素区间](assets/05-spans.svg)、[作用域遮蔽](assets/17-shadow.svg)、[两种父关系](assets/24-links.svg)，区分拼写、绑定与栈上的实例。',
'- **一行加法的去向。** 看 [控制流](assets/25-sum.svg)、[支配树](assets/30-dom.svg)、[φ 选择](assets/32-phi.svg)、[清位掩码](assets/lab-mask.svg)，沿着输入 −2 找到没有变化的累计值。',
'- **一只寄存器的代价。** 看 [依赖关系](assets/43-dependence.svg)、[发射周期](assets/43-schedule.svg)、[冲突图](assets/45-color.svg)、[活跃区间](assets/46-live.svg)，区分结果何时可用与必须保存到何时。','',
'## 绘图约定','',
'1. 浅色底 #f5f5f5，正文与主线 #2d3142，辅助线 #4f5d75，橙色 #eb6c36 提示当前步骤。用粗细、线型、标签和形状保留黑白阅读信息。每张图按自身图注解释虚线。','2. 图在 assets 下保存为可编辑的静态 SVG，文字保持为文字，有独立标题、描述、替代文字和 viewBox。优先使用系统中文字体，技术符号提供等宽回退。无需联网取图。','3. 状态和转移逐边核对。内存图声明单位、地址增长方向和边界。精确数值保留 Markdown 表。小型关系图也可用 Mermaid，详见[第 42 章](07-code-generation/42.md)。','4. 更新时用同一输入重演一遍，检查最短反例、零次循环、共享节点和图外出口。运行下方索引的[生成脚本](scripts/catalog.py)及[图形检查](scripts/check_figures.cjs)。','',
'## 按正文顺序查图','']
parts=re.findall('^### (第.+篇　.+)$',(root/'README.md').read_text(),re.M)
assert len(parts)==10
parts={f'{i:02}':t for i,t in enumerate(parts,1)}
parts['ex']='LLVM 实验'
options='\n'.join(f'<option value="{k}">{escape(v)}</option>' for k,v in parts.items())
pages=[]
seen=set();prev=None
# Keep operators and the end-of-input symbol literal in GitHub tables.
def cell(name,s):
    if '-walk-' not in name:return s
    return re.sub(r'([|*_$\\`\[\]])',r'\\\1',escape(s,quote=False))

for p in files:
    part=p.parent.name[:2]
    if part!=prev:
        prev=part
        lines+=['### '+parts[part],'','| 返回 | 打开插图 | 读图要点 |','|---|---|---|']
    text=p.read_text()
    heading=text.splitlines()[0].removeprefix('# ')
    fig=re.findall(r'!\[([^\]]*)\]\(\.\./assets/([^)]+\.svg)\)',text)
    assert fig,p
    for alt,name in fig:
        svg=ET.parse(root/'assets'/name).getroot()
        title=svg[0].text.strip()
        desc=svg[1].text.strip() or alt
        if '-walk-' not in name:
            title,desc=title.replace('|','／'),desc.replace('|','／')
        ch=p.stem if part!='ex' else '实验'
        lines.append(f'| [{ch}]({p.relative_to(root)}) | [{cell(name,title)}](assets/{name}) | {cell(name,desc)} |')
        _,_,width,height=map(int,svg.attrib['viewBox'].split())
        image='assets/'+escape(name)
        pages.append(f'''<figure id="fig-{escape(Path(name).stem)}" data-part="{part}" data-chapter="{ch}">
  <div class="meta"><a href="{p.relative_to(root)}">{escape(heading)}</a><span>图 {len(pages)+1:02}</span></div>
  <h2>{escape(title)}</h2>
  <a class="image" href="{image}" title="打开原尺寸 SVG"><img src="{image}" width="{width}" height="{height}" alt="{escape(alt)}"></a>
  <figcaption>{escape(desc)}</figcaption>
</figure>''')
        seen.add(name)
    lines.append('')
# Keep rows in a single table per part.
lines=[line for i,line in enumerate(lines) if line or i+1==len(lines) or not (lines[i-1].startswith('|') and lines[i+1].startswith('|'))]
assert seen=={p.name for p in (root/'assets').glob('*.svg')}
assert len(pages)==len(seen)
(root/'FIGURE-GUIDE.md').write_text('\n'.join(lines))
template=(root/'scripts/figures.template.html').read_text()
(root/'figures.html').write_text(template.replace('<!--PARTS-->',options)
                                 .replace('<!--FIGURES-->','\n'.join(pages))
                                 .replace('<!--COUNT-->',str(len(pages))))
print(len(seen),'distinct SVG files')
