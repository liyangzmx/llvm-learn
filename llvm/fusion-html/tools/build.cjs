// Build a standalone edition from the reviewed Markdown. Never rewrite the manuscript.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict')
const md = require('markdown-it')({html:true}), katex = require('katex')
const hl = require('highlight.js/lib/core')
for(const name of ['c','llvm','bash','armasm']) hl.registerLanguage(name,require('highlight.js/lib/languages/'+name))
const out = path.resolve(__dirname,'..'), src = path.resolve(out,'../fusion')
const read = file=>fs.readFileSync(path.join(src,file),'utf8')
const write = (file,text)=>fs.writeFileSync(path.join(out,file),text.replace(/^[ \t]+$/gm,'').trimEnd()+'\n')
const esc = md.utils.escapeHtml
const github = 'https://github.com/liyangzmx/llvm-learn/blob/main/llvm/fusion/'
const icon = i=>`<i data-i="${i}" aria-hidden="true"></i>`
const book = '杨的编译原理学习指南'
const chapters=[], parts=[], search=[], illustrations=[]
const specials={'LEARNING-PATH.md':'guide.html','GLOSSARY.md':'glossary.html','NOTATION.md':'symbols.html',
  'examples/README.md':'lab.html','README.md':'index.html','OUTLINE.md':'index.html#contents',
  'FIGURE-GUIDE.md':'figures.html','figures.html':'figures.html'}
const demos=require('./demos.cjs').catalogue()
for(const line of read('README.md').split('\n')){
  const p=line.match(/^### (第.+篇)　(.+)$/)
  if(p) parts.push({id:parts.length+1,num:p[1],title:p[2],chapters:[]})
  const c=line.match(/^\| (\d\d) \| \[(.+?)\]\((.+?\.md)\) \| (.+?) \|$/)
  if(!c)continue
  const [,id,title,file,q]=c, part=parts.at(-1)
  const item={id,title,file,q,part,href:id+'.html',lessons:demos.filter(d=>d.id===id)}
  chapters.push(item);part.chapters.push(item);specials[file]=item.href
}
assert.equal(chapters.length,59)
assert.equal(parts.length,10)
assert.ok(demos.every(d=>chapters.some(c=>c.id===d.id)))
const {load}=require(path.join(src,'scripts/visuals/lessons.cjs'))
const material=chapters.flatMap(c=>Array.from(read(c.file).matchAll(/<!-- walk:(\w+):([\w-]+) -->/g)))
const available=load([...new Set(material.map(m=>m[1]))])
const walks=new Map(available.map(w=>[w.id,w]))
assert.equal(walks.size,material.length,'Regenerate marked diagrams in the book')
fs.copyFileSync(path.join(src,'scripts/visuals/draw.js'),path.join(out,'assets/draw.js'))
// All diagrams, examples, and fonts are local. Include the KaTeX license with the web fonts.
const kdir=path.dirname(require.resolve('katex'))
const local=path.join(out,'assets/katex')
fs.mkdirSync(path.join(local,'fonts'),{recursive:true})
for(const f of fs.readdirSync(path.join(kdir,'fonts')).filter(f=>f.endsWith('.woff2'))){
  fs.copyFileSync(path.join(kdir,'fonts',f),path.join(local,'fonts',f))
}
fs.copyFileSync(path.join(kdir,'../LICENSE'),path.join(local,'LICENSE.txt'))
write('assets/katex/katex.css',fs.readFileSync(path.join(kdir,'katex.min.css'),'utf8')
  .replace(/format\("woff2"\),[^}]+/g,'format("woff2")'))
fs.cpSync(path.join(src,'assets'),path.join(out,'assets/images'),{recursive:true})
fs.cpSync(path.join(src,'examples'),path.join(out,'examples'),{recursive:true,filter:f=>!f.endsWith('.md')})

function link(file,target){
  if(/^(https?:|#|mailto:)/i.test(target))return target
  const [base,hash]=target.split('#')
  const at=path.posix.normalize(path.posix.join(path.posix.dirname(file),decodeURI(base)))
  const suffix=hash?'#'+hash:''
  if(specials[at])return specials[at]+suffix
  if(at.startsWith('assets/'))return 'assets/images/'+at.slice(7)+suffix
  if(at.startsWith('examples/'))return at+suffix
  return new URL(encodeURI(at)+suffix,github).href
}
let nMath=0
function typeset(tex,displayMode){
  nMath++
  return katex.renderToString(tex,{displayMode,throwOnError:true,trust:false,strict:'ignore',output:'htmlAndMathml'})
}
// Recognise the GitHub inline math delimiters before Markdown can unescape TeX.
md.inline.ruler.before('backticks','formula',(st,silent)=>{
  if(!st.src.startsWith('$`',st.pos))return false
  const end=st.src.indexOf('`$',st.pos+2)
  if(end<0)return false
  if(!silent)st.push('formula','math',0).content=st.src.slice(st.pos+2,end)
  st.pos=end+2
  return true
})
md.renderer.rules.formula=(ts,i)=>typeset(ts[i].content,false)
md.renderer.rules.fence=(ts,i)=>{
  const t=ts[i],kind=t.info.trim(),code=t.content.trimEnd()
  if(kind==='math')return `<div class="equation" tabindex="0">${typeset(code,true)}</div>\n`
  if(kind==='mermaid'){
    // Chapter 42. Preserve both dependencies of the select, including its direct load edge.
    assert.deepEqual([...code.matchAll(/^\s*(\w)(?:\[.*?\])? --> (\w)/gm)].map(m=>m[1]+m[2]),['AL','LC','LM','CM','MS','BS'])
    return fs.readFileSync(path.join(__dirname,'dag.html'),'utf8')
  }
  const lang={sh:'bash',asm:'armasm'}[kind]||kind
  const body=hl.getLanguage(lang)?hl.highlight(code,{language:lang}).value:esc(code)
  return `<div class="listing"><div><span>${({llvm:'LLVM IR',c:'C',sh:'Shell',asm:'AArch64',text:'推演'})[kind]||'示例'}</span><button type="button" data-copy>${icon('copy')}复制</button></div><pre tabindex="0"><code>${body}</code></pre></div>\n`
}
md.renderer.rules.table_open=()=>'<div class="table-wrap" tabindex="0"><table>\n'
md.renderer.rules.table_close=()=>'</table></div>\n'
md.renderer.rules.link_open=(ts,i,opts,env,slf)=>{
  const t=ts[i]
  t.attrSet('href',link(env.file,t.attrGet('href')))
  return slf.renderToken(ts,i,opts)
}
let oldNumber=0
md.renderer.rules.image=(ts,i,opts,env)=>{
  const t=ts[i], url=link(env.file,t.attrGet('src')), name=path.basename(url)
  const svg=read('assets/'+name)
  const [w,h]=svg.match(/viewBox="0 0 (\d+) (\d+)"/).slice(1)
  const title=svg.match(/<title[^>]*>(.*?)<\/title>/s)[1]
  const walk=name.includes('-walk-')?walks.get(name.replace('-walk-','-').replace('.svg','')):null
  // Keep existing bookmarks pointing at the original images when new plates are inserted.
  const anchor=walk?'map-'+walk.id:'fig-'+String(++oldNumber).padStart(2,'0')
  const no=String(illustrations.length+1).padStart(2,'0')
  illustrations.push({no,name,url,title,file:env.file,chapter:env.id,alt:t.content,anchor,walk})
  return `<button id="${anchor}" class="plate" type="button" data-zoom aria-label="放大插图 · ${esc(t.content)}"><img width="${w}" height="${h}" src="${url}" alt="${esc(t.content)}"><span><b>图 ${no}</b>${title}${icon('expand')}</span></button>`
}
function frame(title,content,where='',scripts=[]){
  const nav=(href,name,key)=>`<a href="${href}"${where===key?' aria-current="page"':''}>${name}</a>`
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title===book?book:title+' · '+book)}</title>
<script>try{document.documentElement.dataset.theme=localStorage.getItem('yang-theme')||'light'}catch{}</script>
<link rel="stylesheet" href="assets/katex/katex.css">
<link rel="stylesheet" href="assets/book.css">
<link rel="icon" type="image/svg+xml" href="assets/mark.svg">
${['assets/search.js','assets/book.js',...scripts].map(s=>`<script defer src="${s}"></script>`).join('\n')}
</head>
<body>
<a class="skip" href="#main">跳到正文</a>
<header class="mast"><div class="wrap">
  <a class="brand" href="index.html"><img src="assets/mark.svg" width="34" height="34" alt="">杨的编译原理<span>学习指南</span></a>
  <nav aria-label="全书">${nav('index.html#contents','目录','book')}${nav('demos.html','互动演示','demos')}${nav('figures.html','图册','figures')}${nav('glossary.html','术语','glossary')}${nav('lab.html','LLVM 实验','lab')}</nav>
  <div class="tools"><button data-jump hidden aria-controls="jump" aria-haspopup="dialog">${icon('list')}<span></span></button><button data-search aria-label="搜索全书">${icon('search')}<span>搜索全书</span><kbd>/</kbd></button>
  <button id="theme" aria-label="切换深浅色" title="切换深浅色">${icon('moon')}</button>
  <button id="menu" aria-label="展开导航" aria-expanded="false">${icon('menu')}</button></div>
</div><div id="progress"></div></header>
<main id="main">${content}</main>
<footer class="wrap"><a href="index.html">${book}</a><a href="guide.html">学习路线</a><a href="symbols.html">记号表</a><a href="${github}review/README.md">校勘记录 ↗</a><a href="#main">回到页首 ↑</a></footer>
<dialog id="search" aria-label="全文搜索"><div class="search-head">${icon('search')}<input type="search" aria-label="搜索" placeholder="输入章号、术语或正文片段" autocomplete="off"><button data-close aria-label="关闭搜索">${icon('x')}</button></div><div id="results"></div></dialog>
<dialog id="jump" aria-labelledby="jump-title"><div class="dialog-head"><strong id="jump-title"></strong><button data-close aria-label="关闭目录">${icon('x')}</button></div><nav></nav></dialog>
<dialog id="zoom" aria-label="查看插图">
  <div class="dialog-head"><button data-fit>适应窗口</button><button data-out aria-label="缩小插图">${icon('minus')}</button><output aria-live="polite"></output><button data-in aria-label="放大插图">${icon('plus')}</button><button data-close aria-label="关闭插图">${icon('x')}</button></div>
  <div class="zoom-pane" tabindex="0"><img alt=""></div><p></p>
</dialog>
<dialog id="stage" aria-label="放映"></dialog>
</body>
</html>`
}
const navChapter=(c,d)=>c?`<a href="${c.href}"><small>${d} · 第 ${+c.id} 章</small><strong>${c.title}</strong></a>`:'<a href="index.html#contents">回到全书目录</a>'
// Each lab is a sibling of its section, so the slideshow stays readable on paper.
const labs={
  '01':{section:'s4',id:'read-order',label:'先查还是先读'},
  '07':{section:'s5',id:'subsets',label:'亲手填 DFA 表'},
  '15':{section:'s4',id:'fold',short:'语法树编号',label:'给语法树编结构号'},
  '16':{section:'s2',id:'attributes',short:'属性求值顺序',label:'排出属性求值顺序'},
  '17':{section:'s3',id:'versions',short:'复制符号表',label:'复制符号表路径'},
  '18':{section:'s5',id:'unify',short:'解类型等式',label:'动手解类型等式'},
  '19':{section:'s1',id:'reuse',short:'能否复用读数',label:'哪些读取可以省掉？',template:'steps'},
  '20':{section:'s3',id:'numbers',short:'填写值号',label:'给每个结果找值号',template:'steps'},
  '21':{section:'s3',id:'patch',short:'回填跳转',label:'填完六个跳转再试跑',template:'steps'},
  '22':{section:'s3',id:'layout',short:'摆放结构体字段',label:'把字段放进字节格',template:'steps'},
  '23':{section:'s2',id:'frames',short:'递归拆栈',label:'搭好栈帧，再逐层返回',template:'steps'},
  '24':{section:'s3',id:'closures',short:'闭包和共享环境',label:'谁在使用同一份计数器？',template:'steps'},
  guide:[
    {section:'s7',id:'visit',label:'去程存入，回程相加',template:'steps'},
    {section:'s10',id:'trace-count',label:'对照汇编，填完寄存器和内存',template:'steps',interactive:true}
  ],
  '44':{section:'s0',id:'assign',short:'分配寄存器',label:'自己分配寄存器',template:'register'}
}
for(const [number,sec,id,short,label] of require('./labs.cjs')){
  const k=String(number).padStart(2,'0')
  assert.ok(!labs[k]&&chapters.some(c=>c.id===k)&&fs.existsSync(path.join(out,'assets/labs',id+'.js')),id)
  labs[k]={id,section:'s'+sec,short,label,template:'steps',interactive:true}
}
function article(item){
  const {file,id,part,title,href,lessons=[]}=item, chapter=!!part
  const source=read(file),pageLabs=[].concat(labs[id]||[])
  const content=chapter?source.split('\n').slice(4).join('\n').split(/\n---\s*\n\[/)[0]:source.replace(/^# .+\n+/,'').replace(/^\[.*?\n\n/,'')
  if(chapter)assert.ok(source.split('\n')[2].includes('[全书目录]') && content && !content.includes('[全书目录]'),file+' navigation')
  const env={file,id}, meta=[], blocks=content.split(/(?=^## )/m).map((raw,i)=>{
    const heading=raw.match(/^## (.+)\n/),key='s'+i
    const label=heading?.[1]||'开篇'
    if(heading)meta.push([key,label])
    const text=raw.replace(/^## .+\n/,'').trim()
    search.push([href+'#'+key,(chapter?id+' · ':'')+title,label,text.replace(/<!--.*?-->/g,'').replace(/[\n`$#*|]/g,' ').replace(/\]\([^)]+\)/g,']').replace(/\s+/g,' ')])
    const html=md.render(text,env).replace(/<!-- walk:\w+:([\w-]+) -->([\s\S]*?)<!-- \/walk -->/g,(_,key,inside)=>{
      const w=walks.get(key)
      assert.equal(w.ch,id,key)
      const n=w.steps.length
      const control=`<div class="walk-bar"><button type="button" data-watch="${key}">${icon('play')}一步步看<span>${n} 步</span></button><button type="button" data-notes aria-expanded="true" aria-controls="notes-${key}">收起讲解</button></div>`
      assert.ok(inside.includes('<ol>'),key)
      return `<div class="walk" id="walk-${key}">${inside.replace('<ol>',control+'<ol id="notes-'+key+'">')}</div>`
    })
    let trial=''
    const lab=pageLabs.find(l=>l.section===key)
    if(lab){
      trial=fs.readFileSync(path.join(__dirname,(lab.template||lab.id)+'.html'),'utf8')
      if(lab.template==='steps')trial=trial.replaceAll('{{id}}',lab.id).replace('{{title}}',esc(lab.label))
      meta.push([lab.id,'试一试 · '+lab.label])
    }
    const demoBlock=lessons.filter(d=>label.startsWith(+id+'.'+d.section+' ')).map(d=>{
      meta.push([d.anchor,'演示 · '+d.title])
      search.push([href+'#'+d.anchor,id+' · '+title,'演示 · '+d.title,d.intro])
      return `<div id="${d.anchor}" class="demo" data-script="${d.key}"></div>`
    }).join('')
    return `<section id="${key}" data-label="${esc(label)}">${heading?'<h2>'+esc(label)+'</h2>':''}\n${html}${demoBlock}</section>${trial}`
  }).join('\n')
  for(const d of lessons)assert.ok(blocks.includes('id="'+d.anchor+'"'),file+' '+d.key)
  const triggers=lessons.map(d=>`<a href="#${d.anchor}" class="demo-link">${icon('play')}${lessons.length===1?'交互演示':esc(d.title)}</a>`).join('')
  const crumb=chapter?`<a href="index.html#p${part.id}">${icon('back')}${part.num}　${part.title}</a>`:'<a href="index.html">← 阅读首页</a>'
  if(chapter)assert.equal(pageLabs.length,1,file+' needs a practice exercise')
  const controls=chapter?`<div class="actions"${lessons.length>1?' id="demos"':''}><button data-deck>${icon('screen')}逐页放映</button><a class="lab-link" href="#${pageLabs[0].id}">${icon('list')}动手练习</a>${triggers}<button data-size aria-label="调节字号">字号 <b>A</b></button></div>`:''
  const side=meta.map(([key,label])=>`<a href="#${key}" class="${key.startsWith('demo')?'demo-link':''}">${esc(label)}</a>`).join('')
  const local=illustrations.filter(f=>f.walk&&f.chapter===id).map(f=>f.walk)
  const data=JSON.stringify(local.map(({id,title,steps,frames})=>({id,title,steps,frames}))).replaceAll('<','\\u003c')
  const body=`<div class="reading wrap" data-id="${id}">
    <div class="reading-body">
    <div class="chapter-head">${crumb}
    <h1>${chapter?`<span>第 ${+id} 章</span>`:''}${esc(title)}</h1>
    ${chapter?`<p>${item.q}</p>`:''}${controls}</div>
    ${local.length?`<script id="walk-data" type="application/json">${data}</script><details class="walk-index"><summary>逐步图解 · ${local.length} 幅</summary>${local.map(w=>`<a href="#walk-${w.id}">${icon('list')}${esc(w.title)}</a>`).join('')}</details>`:''}
    <details class="local-mobile"><summary>本页目录</summary>${side}</details>
    <article>${blocks}</article>
    ${chapter?`<nav class="pager">${navChapter(chapters[+id-2],'上一章')}${navChapter(chapters[+id],'下一章')}</nav>`:''}
    </div>
    <aside><b>${chapter?'本章目录':'本页目录'}</b><nav>${side}</nav>
    <div class="tools-foot"><a href="symbols.html">数学记号</a><a href="${github+file}">原稿 ↗</a></div></aside>
    </div>`
  const scripts=local.length?['assets/draw.js']:[]
  for(const lab of pageLabs){
    assert.ok(blocks.includes('id="'+lab.id+'"'),file+' lab')
    if(lab.template==='steps'&&!scripts.includes('assets/steps.js'))scripts.push('assets/steps.js')
    if(lab.interactive)scripts.push('assets/labs/paper.js','assets/labs/'+lab.id+'.js')
    else if(!lab.template||lab.template==='steps')scripts.push('assets/'+lab.id+'.js')
  }
  for(const name of new Set(lessons.flatMap(d=>d.scripts)))scripts.push('assets/'+name)
  write(href,frame((chapter?`第 ${+id} 章　`:'')+title,body,chapter?'book':id,scripts))
}
for(const item of chapters)article(item)
for(const f of ['GLOSSARY.md','NOTATION.md','LEARNING-PATH.md','examples/README.md']){
  article({file:f,id:specials[f].split('.')[0],title:read(f).split('\n')[0].slice(2),href:specials[f]})
}
assert.equal(oldNumber,87)
assert.equal(illustrations.length,87+walks.size)
write('assets/search.js','window.bookIndex='+JSON.stringify(search)+';')


function cover(){
  const steps=['先看运算顺序','算出乘积','相加得到结果']
  return `<div class="cover-art">
  <div class="sketch" aria-label="表达式求值演示，令 s 为 3，x 为 2">
    <div class="sketch-head"><span>s = 3　 x = 2</span><code>s + 4 * x</code></div>
    <svg class="tree" viewBox="0 0 480 252" role="img" aria-label="表达式树。先算四乘二得到八，再与三相加得到十一。">
      <g fill="none" stroke="currentColor" stroke-width="2"><path class="edge top" d="M204 58L104 112M239 58L322 112"/><path class="edge lower" d="M322 138L252 198M357 138L422 198"/></g>
      <g class="node root"><circle cx="222" cy="47" r="31"/><text x="222" y="49">+</text></g>
      <g class="node leaf left"><rect x="51" y="95" width="66" height="56" rx="10"/><text x="84" y="125">s</text></g>
      <g class="node product"><circle cx="339" cy="123" r="30"/><text x="339" y="125">×</text></g>
      <g class="node leaf operands"><rect x="203" y="183" width="66" height="56" rx="10"/><text x="236" y="213">4</text><rect x="405" y="183" width="66" height="56" rx="10"/><text x="438" y="213">x</text></g>
      <path class="measure" d="M24 177v40h142"/><text class="figlabel" x="38" y="202">图 01　表达式树</text>
    </svg>
    <div class="sketch-ctrl"><button aria-label="上一步" data-cover="-1">${icon('back')}</button><span aria-live="polite"><b>01 / 03</b>　${steps[0]}</span><button aria-label="下一步" data-cover="1">${icon('next')}</button></div>
  </div></div>`
}
const toc=parts.map(p=>`<section id="p${p.id}" class="part"><h3><span>${p.num}</span>${p.title}</h3>${p.chapters.map(c=>`<div class="toc-row"><a href="${c.href}"><b>${c.id}</b><span><strong>${esc(c.title)}</strong><small>${esc(c.q)}</small></span>${icon('next')}</a>${c.lessons.length?`<a class="jump" href="${c.href}#${c.lessons.length>1?'demos':c.lessons[0].anchor}" aria-label="第 ${+c.id} 章，${c.lessons.length} 个演示">${icon('play')}演示${c.lessons.length>1?' ×'+c.lessons.length:''}</a>`:''}</div>`).join('\n')}</section>`).join('')
const home=`<div class="cover"><div class="wrap hero">
  <div class="hero-text">
  <div class="eyebrow"><span></span> C 语言 · LLVM 18.1.8</div>
  <h1>杨的编译原理<br><em>学习指南</em></h1>
  <p>从一段 C 程序出发，沿着语法树、控制流和寄存器，一步步读懂 LLVM 怎样生成机器指令。</p>
  <div class="entry"><a id="resume" class="primary" href="01.html"><span>开始阅读</span>${icon('next')}</a><a href="demos.html">${icon('play')}互动演示</a></div>
  </div>${cover()}</div></div>
  <div class="wrap catalogue" id="contents"><div class="toc-top"><h2>全书目录</h2><span>10 篇　/　59 章　/　${demos.length} 个演示　/　<a href="demos.html#walks">${walks.size} 幅逐步图解</a></span><a href="guide.html">按目标选路线 ${icon('next')}</a></div>
  <div class="toc-view"><nav class="parts" aria-label="分篇目录">${parts.map(p=>`<a href="#p${p.id}"><span>${String(p.id).padStart(2,'0')}</span>${p.title}</a>`).join('')}</nav><div>${toc}</div></div>
  </div>`
write('index.html',frame(book,home,'book'))
const lead=(title,note)=>`<div class="page-title"><h1>${title}</h1><p>${note}</p></div>`
const demoCards=demos.map(c=>{
  const chapter=chapters.find(ch=>ch.id===c.id)
  return `<div class="tile" data-ch="${c.id}" data-topic="${esc(chapter.title)}" data-part="${chapter.part.id}"${c.custom?' data-custom':''}><a href="${chapter.href}#${c.play}"><div class="tile-pic" aria-hidden="true">${c.poster}<span>${icon('play')}</span></div><div class="tile-copy"><small>第 ${+c.id} 章　·　${c.cases} 个案例　·　${c.steps} 步${c.custom?'　·　可改输入':''}</small><h2>${esc(c.title)}</h2><p>${esc(c.intro)}</p></div></a><a class="read-more" href="${chapter.href}#${c.anchor}">回到正文 ${icon('next')}</a></div>`
}).join('\n')
const filters=`<div class="gallery-tools demo-filters"><input type="search" placeholder="章号、算法或关键词" aria-label="搜索演示"><select aria-label="按篇筛选"><option value="">全部篇章</option>${parts.map(p=>`<option value="${p.id}">${p.num} · ${esc(p.title)}</option>`).join('')}</select><label><input type="checkbox"> 只看可改输入</label><output>${demos.length} 个演示</output></div>`
const directory=parts.map(p=>{
  const rows=illustrations.filter(f=>f.walk&&p.chapters.some(ch=>ch.id===f.chapter))
  if(!rows.length)return ''
  return `<details><summary>${p.num} · ${p.title}　${rows.length} 幅</summary>${rows.map(f=>
    `<div><a href="${f.chapter}.html#walk-${f.walk.id}"><b>${f.chapter}</b> ${f.title}</a><a href="${f.chapter}.html#play-${f.walk.id}">${icon('play')}${f.walk.steps.length} 步</a></div>`
  ).join('')}</details>`
}).join('')
const library=`<section class="walk-list" id="walks"><h2>逐步图解</h2><p>点图名回到正文，点步数开始放映。共 ${walks.size} 幅。</p>${directory}</section>`
const practiceLinks=parts.map(part=>{
  const active=part.chapters.filter(c=>labs[c.id])
  if(!active.length)return ''
  const items=active.map(c=>{
    const {id,label,short}=labs[c.id]
    return `<a href="${c.href}#${id}"><b>${c.id}</b> ${short||label}</a>`
  }).join('')
  return `<details><summary>${part.num}　${part.title}<span>${active.length} 项</span></summary><nav class="practice-links" aria-label="${part.num}">${items}</nav></details>`
}).join('')
const practices=`<section class="practice-index" id="practice"><h2>动手练习</h2><p>每章一题。选好输入后逐步作答，可以退回上一步。想把几章串起来，可从<a href="guide.html#visit">递归计数器</a>、<a href="guide.html#s8">拆边计数</a>或<a href="guide.html#trace-count">读写寄存器</a>开始。</p>${practiceLinks}</section>`
write('demos.html',frame('互动演示',`<div class="wrap">${lead('互动演示','左右滑动或按方向键逐步推演，空格键控制播放，Esc 返回正文。也可以按篇查找<a href="#practice">动手练习</a>和<a href="#walks">逐步图解</a>。')}<h2 id="cases">多案例演示</h2>${filters}<div class="tiles">${demoCards}</div>${practices}${library}</div>`,'demos'))
const gallery=illustrations.map(i=>`<figure data-ch="${i.chapter}"><button type="button" data-zoom aria-label="放大 · ${i.title}"><img loading="lazy" src="${i.url}" alt="${esc(i.alt)}"></button><figcaption><a href="${specials[i.file]}#${i.anchor}">${i.chapter==='lab'?'实验':'第 '+Number(i.chapter)+' 章'}　${i.title} ${icon('next')}</a></figcaption></figure>`).join('\n')
write('figures.html',frame('插图册',`<div class="wrap">${lead('插图册','点图放大查看，点图名回到对应段落。')}
<div class="gallery-tools"><input type="search" placeholder="搜索章号或图名" aria-label="搜索章号或图名"><label><input type="checkbox"> 灰度预览</label><output>${illustrations.length} 幅</output><button data-print>打印选图</button></div><div class="gallery">${gallery}</div></div>`,'figures'))
console.log(`${chapters.length} chapters, ${parts.length} parts, ${demos.length} demos, ${nMath} math, ${illustrations.length} figures, ${walks.size} step diagrams`)
