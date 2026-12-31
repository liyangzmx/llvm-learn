(() => {
'use strict'
const $=(q,root=document)=>root.querySelector(q), all=(q,root=document)=>Array.from(root.querySelectorAll(q))
const paths={
 list:'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1', plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 back:'M20 12H4m7-7-7 7 7 7', next:'M4 12h16m-7-7 7 7-7 7',
 search:'M17 17l5 5M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0',
 menu:'M3 6h18M3 12h18M3 18h18', x:'M5 5l14 14M5 19 19 5',
 expand:'M14 3h7v7m0-7-7 7M10 21H3v-7m0 7 7-7',
 screen:'M3 4h18v13H3zM12 17v4m-4 0h8M10 8l5 2.5L10 13z',
 play:'M6 3.5v17L20 12z',pause:'M8 5v14M16 5v14',replay:'M3 3v6h6M3 9a9 9 0 1 1 0 7',
 copy:'M8 8h12v13H8zM15 5V3H4v13h1', moon:'M20.4 14A9 9 0 0 1 10 3.6 9 9 0 1 0 20.4 14Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.6 1.6M18.4 18.4 20 20M4 20l1.6-1.6M18.4 5.6 20 4'
}
const image=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`
const ic=k=>`<i data-i="${k}" aria-hidden="true">${image(k)}</i>`
all('[data-i]').forEach(i=>i.innerHTML=image(i.dataset.i))
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function save(k,v){try{localStorage.setItem('yang-'+k,v)}catch{}}
function load(k){try{return localStorage.getItem('yang-'+k)}catch{return null}}
const html=document.documentElement, reader=$('.reading'), stage=$('#stage'), search=$('#search')
function theme(name){
  html.dataset.theme=name
  $('#theme').innerHTML=ic(name==='dark'?'sun':'moon')
}
theme(html.dataset.theme||'light')
$('#theme').onclick=()=>{
  theme(html.dataset.theme==='dark'?'light':'dark');save('theme',html.dataset.theme)
}
function menu(open){
  $('.mast').classList.toggle('open',open)
  $('#menu').setAttribute('aria-expanded',String(open))
  $('#menu').setAttribute('aria-label',open?'收起导航':'展开导航')
}
$('#menu').onclick=()=>menu(!$('.mast').classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('#menu')&&$('.mast.open'))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('.mast.open'))menu(false)})
matchMedia('(min-width:740px)').addEventListener('change',()=>menu(false))
const num=reader?.dataset.id
if(/^\d\d$/.test(num))save('chapter',num)
const last=load('chapter')
if($('#resume')&&last&&+last>=1&&+last<=59&&/^\d\d$/.test(last)){
  $('#resume').href=last+'.html'; $('#resume span').textContent='继续读第 '+Number(last)+' 章'
}
const sizes=[0,20,22,16,18],sizeButton=$('[data-size]')
let size=Number(load('size'))||0
function applySize(){
  if(size&&sizes.includes(size))html.style.setProperty('--font',size+'px')
  else html.style.removeProperty('--font')
  if(!sizeButton)return
  $('b',sizeButton).textContent=size||'A'
  sizeButton.title='调节字号，当前'+(size?size+' 像素':'随窗口自动调整')
  sizeButton.setAttribute('aria-label',sizeButton.title)
}
applySize()
if(sizeButton)sizeButton.onclick=()=>{
  size=sizes[(sizes.indexOf(size)+1)%sizes.length]
  save('size',size);applySize()
}
const items=all('.parts a,aside nav a').map(a=>[a,document.getElementById(a.hash.slice(1))])
const jump=$('#jump'),jumpButton=$('[data-jump]')
if(items.length){
  const name=$('aside b')?.textContent||'分篇目录'
  jumpButton.hidden=false
  $('span',jumpButton).textContent=name.slice(0,2)
  jumpButton.setAttribute('aria-label',name)
  $('#jump-title').textContent=name
  const links=items.map(([a])=>a.cloneNode(true))
  $('nav',jump).append(...links)
  jumpButton.onclick=()=>{
    links.forEach((a,i)=>{
      if(items[i][0].classList.contains('active')) a.setAttribute('aria-current','location')
      else a.removeAttribute('aria-current')
    })
    jump.showModal()
    $('a[aria-current]',jump)?.scrollIntoView({block:'nearest'})
  }
  $('nav',jump).onclick=e=>{if(e.target.closest('a'))jump.close()}
  // The original in-page outline remains available if JavaScript is disabled.
  $('.local-mobile')?.setAttribute('hidden','')
}
function scrollState(){
  if(stage.open)return
  const bottom=html.scrollHeight-innerHeight
  if(reader)$('#progress').style.width=(bottom>0?Math.min(100,scrollY/bottom*100):0)+'%'
  const current=items.filter(([,s])=>s&&s.getBoundingClientRect().top<130).at(-1)||items[0]
  for(const [a] of items)a.classList.toggle('active',a===current?.[0])
}
window.addEventListener('scroll',scrollState,{passive:true})
window.addEventListener('resize',scrollState)
window.addEventListener('load',scrollState)
scrollState()
all('.local-mobile a').forEach(a=>a.onclick=()=>a.parentNode.open=false)
all('[data-copy]').forEach(b=>b.onclick=async()=>{
  const pre=$('pre',b.closest('.listing'))
  try{await navigator.clipboard.writeText(pre.textContent); b.textContent='已复制'}
  catch{
    const s=getSelection(), r=document.createRange(); r.selectNodeContents(pre);s.removeAllRanges();s.addRange(r)
    b.textContent='已选中，请复制'
  }
  setTimeout(()=>b.innerHTML=ic('copy')+'复制',2000)
})
// Some browsers hide scrollbars on touch screens. Mark only content that overflows.
const wideBlocks=all('article .table-wrap,article .equation,article .listing pre')
function checkWidth(el){
  const box=el.closest('.listing')||el
  const wide=el.clientWidth>0&&el.scrollWidth>el.clientWidth+2
  let hint=box.nextElementSibling
  if(!hint?.matches('.pan-hint')){
    if(!wide)return
    hint=document.createElement('small')
    hint.className='pan-hint'
    hint.textContent='↔ 左右滑动查看更多'
    box.after(hint)
  }
  hint.hidden=!wide
  if(el.matches('.table-wrap')){
    const row=$('tr',el)
    el.classList.toggle('can-scroll',wide)
    el.classList.toggle('pin',wide&&row?.cells.length>=4&&row.cells[0].offsetWidth<el.clientWidth*.3)
  }
}
const watchWidth=new ResizeObserver(entries=>entries.forEach(e=>checkWidth(e.target)))
wideBlocks.forEach(el=>watchWidth.observe(el))
document.fonts.ready.then(()=>wideBlocks.forEach(checkWidth))
all('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close())
for(const d of [search,jump,$('#zoom')]) d.addEventListener('click',e=>{
  const r=d.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()
})
// Pan only the image, leaving the toolbar and caption within reach.
const viewer=$('#zoom'),pane=$('.zoom-pane',viewer),picture=$('img',pane)
let scale=1
function zoomTo(value,reset=false){
  const ratio=(offset,visible,total)=>reset ? .5 : (offset+visible/2)/Math.max(1,total)
  const x=ratio(pane.scrollLeft,pane.clientWidth,pane.scrollWidth)
  const y=ratio(pane.scrollTop,pane.clientHeight,pane.scrollHeight)
  scale=Math.min(4,Math.max(1,value))
  const fit=Math.min(pane.clientWidth,pane.clientHeight*parseFloat(picture.dataset.ratio))
  picture.style.width=Math.round(fit*scale)+'px'
  $('output',viewer).textContent=Math.round(scale*100)+'%'
  $('[data-out]',viewer).disabled=scale===1
  $('[data-in]',viewer).disabled=scale===4
  pane.scrollLeft=pane.scrollWidth*x-pane.clientWidth/2
  pane.scrollTop=reset?0:pane.scrollHeight*y-pane.clientHeight/2
}
$('[data-in]',viewer).onclick=()=>zoomTo(scale+.5)
$('[data-out]',viewer).onclick=()=>zoomTo(scale-.5)
$('[data-fit]',viewer).onclick=()=>zoomTo(1,true)
picture.onclick=()=>zoomTo(scale>1?1:2,true)
new ResizeObserver(()=>{if(viewer.open)zoomTo(scale)}).observe(pane)
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-zoom]')
  if(!b)return
  const img=$('img',b)
  picture.src=img.src;picture.alt=img.alt;$('p',viewer).textContent=img.alt
  picture.dataset.ratio=img.naturalHeight?img.naturalWidth/img.naturalHeight:2
  picture.onload=()=>{
    picture.dataset.ratio=picture.naturalWidth/picture.naturalHeight
    zoomTo(scale,true)
  }
  viewer.classList.toggle('grayscale',!!$('.gallery.grayscale'))
  viewer.showModal()
  zoomTo(Math.min(2,Math.ceil(2*img.clientWidth*1.25/pane.clientWidth)/2),true)
})
if($('.gallery')){
  const g=$('.gallery'),pics=all('figure',g)
  $('.gallery-tools input[type=search]').oninput=e=>{
    const term=e.target.value.trim().toLowerCase(),ch=term.match(/^(?:第\s*)?(\d{1,2})\s*章?$/)
    for(const f of pics)f.hidden=ch?+ch[1]!==+f.dataset.ch:!(f.textContent+$('img',f).alt).toLowerCase().includes(term)
    const count=pics.filter(f=>!f.hidden).length
    $('output').textContent=count+' 幅';$('[data-print]').disabled=!count
  }
  $('.gallery-tools input[type=checkbox]').onchange=e=>g.classList.toggle('grayscale',e.target.checked)
  $('[data-print]').onclick=async()=>{
    await Promise.all(all('figure:not([hidden]) img').map(img=>{img.loading='eager';return img.decode()}));window.print()
  }
}
const filters=$('.demo-filters')
if(filters){
  const field=$('input[type=search]',filters),part=$('select',filters),tiles=all('.tile')
  const custom=$('input[type=checkbox]',filters)
  function filter(){
    const term=field.value.trim().toLowerCase(),ch=term.match(/^(?:第\s*)?(\d{1,2})\s*章?$/)
    for(const t of tiles){
      const hit=ch?+ch[1]===+t.dataset.ch:(t.dataset.topic+' '+t.textContent).toLowerCase().includes(term)
      t.hidden=!hit||(part.value!==''&&part.value!==t.dataset.part)||(custom.checked&&!t.hasAttribute('data-custom'))
    }
    const n=tiles.filter(t=>!t.hidden).length
    $('output',filters).textContent=n?n+' 个演示':'没有匹配的演示，请换个关键词或篇章'
  }
  field.oninput=part.onchange=custom.onchange=filter
  filter()
}
if($('.sketch')){
  let step=0
  const labels=['先看运算顺序','4 × 2 得到 8','3 + 8 得到 11']
  function paint(){
    $('.sketch').dataset.step=step
    $('.sketch-ctrl span').innerHTML='<b>0'+(step+1)+' / 03</b>　'+labels[step]
    $('.root text').textContent=step===2?'11':'+'
    $('.left text').textContent=step?'3':'s';$('.product text').textContent=step?'8':'×'
    $('.operands text:last-child').textContent=step?'2':'x'
    $('[data-cover="-1"]').disabled=!step
    const end=$('[data-cover="1"]')
    end.innerHTML=ic(step===2?'replay':'next')
    end.setAttribute('aria-label',step===2?'重新开始':'下一步')
  }
  all('[data-cover]').forEach(b=>b.onclick=()=>{step=(step+ +b.dataset.cover+3)%3;paint()})
  paint()
}
// Search title, section and body without fetch(), including under file://.
const input=$('input',search),results=$('#results')
let selected=0
function find(){
  const term=input.value.trim().toLowerCase()
  const chapter=term.match(/^(?:第\s*)?(\d\d?)\s*章?$/)
  const match=s=>s.toLowerCase().indexOf(term)
  const mark=s=>{
    const i=match(s)
    if(!term||i<0)return esc(s)
    return esc(s.slice(0,i))+'<mark>'+esc(s.slice(i,i+term.length))+'</mark>'+esc(s.slice(i+term.length))
  }
  const hits=[]
  for(const [url,name,label,text] of window.bookIndex){
    const pos=match(text)
    const score=chapter? (+name.slice(0,2)===+chapter[1]?4:0):
      (!term?(label==='开篇'&&/^(01|07|13|28|32|45|57) /.test(name)?1:0):
      match(name)>=0?3:match(label)>=0?2:pos>=0?1:0)
    if(score)hits.push({score,url,name,label,snippet:text.slice(Math.max(0,pos-14),Math.max(0,pos)+47)})
  }
  selected=0
  results.innerHTML=hits.sort((a,b)=>b.score-a.score).slice(0,45).map((h,i)=>
    `<a href="${h.url}" class="${i===0?'selected':''}"><strong>${mark(h.name)}</strong>　${mark(h.label)}<small>${mark(h.snippet)}…</small></a>`
  ).join('')||'<p>没有匹配结果。试试「闭包」「SSA」或章号。</p>'
  results.scrollTop=0
}
results.onclick=e=>{if(e.target.closest('a'))search.close()}
input.oninput=find
$('[data-search]').onclick=()=>{search.showModal();input.focus();input.select();find()}
search.onkeydown=e=>{
  if(e.isComposing||!['ArrowDown','ArrowUp','Enter'].includes(e.key)||e.target!==input)return
  const a=all('a',results)
  if(!a.length)return
  e.preventDefault()
  if(e.key==='Enter'){a[selected].click();return}
  a[selected].classList.remove('selected')
  selected=(selected+(e.key==='ArrowDown'?1:-1)+a.length)%a.length
  a[selected].classList.add('selected');a[selected].scrollIntoView({block:'nearest'})
}


// The projector has two tracks: the selected algorithm case or a full chapter.
const players=new Map()
function pauseOthers(keep){for(const [host,p] of players)if(host!==keep)p.stop()}
let presentation=null,restore=null,ownsFullscreen=false,stageRoute=''
const button=(name,title,glyph,primary=false)=>`<button type="button" data-${name}${primary?' class="primary"':''}>${glyph?ic(glyph):''}${title}</button>`
function project(title,controller,restoreView){
  pauseOthers()
  presentation=controller;restore=restoreView;stageRoute=location.hash
  stage.innerHTML=`<div class="stage-top"><span>${esc(title)}</span><div class="stage-tools">${button('full','全屏','expand')}${button('quit','退出','x')}</div></div>`
  const full=$('[data-full]',stage)
  full.setAttribute('aria-label','全屏')
  full.hidden=!document.fullscreenEnabled
  full.onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else {
        // Dialogs themselves cannot be fullscreen elements. Project the document.
        await document.documentElement.requestFullscreen()
        ownsFullscreen=true
      }
    }catch{full.hidden=true}
  }
  $('[data-quit]',stage).onclick=()=>stage.close()
}
document.addEventListener('fullscreenchange',()=>{
  if(!document.fullscreenElement)ownsFullscreen=false
  const b=$('[data-full]',stage)
  if(b){
    const label=document.fullscreenElement?'退出全屏':'全屏'
    b.innerHTML=ic('expand')+label
    b.setAttribute('aria-label',label)
  }
})
stage.addEventListener('close',()=>{
  if(ownsFullscreen&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  presentation?.stop?.()
  restore?.();restore=null;presentation=null;stage.replaceChildren()
  const origin=Array.from(players.keys()).find(host=>playHash(host)===stageRoute)
  if(origin&&location.hash===stageRoute){
    location.replace('#'+origin.id)
    origin.scrollIntoView({block:'start'})
  }
})
const clamp=(x,n)=>Math.max(0,Math.min(x,n-1))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const portrait=matchMedia('(max-width:600px) and (orientation:portrait)')
// Use the taller plot on portrait tablets as well as phones.
const tallPlot=matchMedia('(orientation:portrait) and (max-aspect-ratio: 4/5)')
function drawing(step){
  if(step.walk)return [window.drawSequence(step.walk,step.index,portrait.matches||tallPlot.matches),step.note]
  return portrait.matches&&step.portrait
    ? [step.portrait,step.portraitNote||step.note] : [step.html,step.note]
}
const zoomControl='<button class="scene-size" aria-label="放大推演图" aria-pressed="false">'+ic('expand')+'<span>放大</span></button>'
function sizeControl(host,zoomed){
  const button=$('.scene-size',host)
  host.classList.toggle('magnified',zoomed)
  button.setAttribute('aria-pressed',String(zoomed))
  button.setAttribute('aria-label',zoomed?'恢复整幅推演图':'放大推演图')
  $('span',button).textContent=zoomed?'全图':'放大'
  $('.scene',host).scrollTo(0,0)
}
document.addEventListener('click',e=>{
  const control=e.target.closest('.scene-size')
  if(control)sizeControl(control.closest('.demo'),control.getAttribute('aria-pressed')!=='true')
})
// Rotation changes only the drawing. Do not replay the algorithm or reset its case.
for(const query of [portrait,tallPlot])query.addEventListener('change',()=>{
  for(const p of players.values())if(p!==presentation)p.redraw()
  presentation?.redraw()
})
let swipe
stage.addEventListener('touchstart',e=>{
  swipe=null
  const t=e.touches[0]
  if(e.touches.length!==1||t.clientX<25||t.clientX>innerWidth-25)return
  if(e.target.closest('a,button,input,select,.magnified .scene,.zoom-pane'))return
  const local=e.target.closest('pre,.equation,.table-wrap')
  if(local&&local.scrollWidth>local.clientWidth+1)return
  swipe=[t.clientX,t.clientY]
},{passive:true})
stage.addEventListener('touchend',e=>{
  if(!swipe)return
  const t=e.changedTouches[0],dx=t.clientX-swipe[0],dy=t.clientY-swipe[1]
  swipe=null
  if(Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy))presentation?.move(dx<0?1:-1)
},{passive:true})
stage.addEventListener('touchcancel',()=>{swipe=null})
function sceneChange(box,content,animate){
  // Move a uniquely labelled object from its previous coordinate, never animate duplicated labels.
  function labels(){
    const map=new Map()
    for(const el of all('svg text',box)){
      const key=el.textContent.trim()
      map.set(key,map.has(key)?null:el)
    }
    return map
  }
  const before=labels()
  const paths=new Set(all('[data-plot] path',box).map(el=>el.getAttribute('d')))
  box.innerHTML=content
  if(!animate||reduced.matches)return
  for(const el of all('[data-plot] path',box)){
    if(paths.has(el.getAttribute('d'))||el.hasAttribute('stroke-dasharray'))continue
    const length=el.getTotalLength()
    el.animate([{strokeDasharray:length+'px',strokeDashoffset:length+'px'},
      {strokeDasharray:length+'px',strokeDashoffset:'0px'}],{duration:380,easing:'ease-out'})
  }
  for(const [key,el] of labels()){
    const old=before.get(key)
    if(!old||!el||el.hasAttribute('transform')||old.hasAttribute('transform'))continue
    const dx=+old.getAttribute('x')-el.getAttribute('x'),dy=+old.getAttribute('y')-el.getAttribute('y')
    if(Math.hypot(dx,dy)>8&&Math.hypot(dx,dy)<260){
      el.animate([{transform:`translate(${dx}px,${dy}px)`,opacity:.5},{transform:'none',opacity:1}],{duration:320,easing:'ease-out'})
    }
  }
}
const playHash=host=>'#'+host.id.replace(/^demo/,'play')
window.lessonDemo=data=>{
  const key=document.currentScript.getAttribute('src').split('/').pop().slice(0,-3)
  mount(data,all('article .demo').find(host=>host.dataset.script===key))
}
function mount(data,host,opener){
  host.tabIndex=0
  host.setAttribute('role','region')
  host.setAttribute('aria-label',data.title+'。左右键逐步演示。')
  host.innerHTML=`<div class="demo-head"><div><small>互动演示</small><h3>${esc(data.title)}</h3></div>
    <button type="button" class="present">${ic('screen')}放映</button></div>
    <div class="demo-intro">${esc(data.intro)}</div>
    <div class="demo-config">
      <div class="variants" role="group" aria-label="演示案例">${data.cases.map((c,i)=>`<button type="button" data-case="${i}">${esc(c.label)}</button>`).join('')}</div>
      <label class="case-picker">案例<select aria-label="选择演示案例">${data.cases.map((c,i)=>`<option value="${i}">${esc(c.label)}</option>`).join('')}</select></label>
      ${data.custom?'<button type="button" class="try-input">改输入</button>':''}
      ${zoomControl}
    </div>
    <div class="scene" tabindex="0" aria-label="推演图"></div>
    <div class="step-caption" aria-live="polite" aria-atomic="true"><div class="step-head"><strong></strong><b></b></div><span></span></div>
    <div class="demo-ctrl"><div class="rail"><input type="range" min="1" value="1" aria-label="定位到演示步骤"></div>
      <div class="buttons">${button('run','播放','play')}<select data-speed aria-label="播放速度"><option value="5600">0.5×</option><option value="2800" selected>1×</option><option value="1400">2×</option></select></div>
      <div class="buttons">${button('prev','上一步','back')}${button('next','下一步','next',true)}</div></div>`
  let choice=0,index=0,timer=null
  const picker=$('.case-picker select',host),presetCount=data.cases.length
  const run=$('[data-run]',host),speed=$('[data-speed]',host),prev=$('[data-prev]',host),next=$('[data-next]',host),rail=$('input',host)
  const steps=()=>data.cases[choice].steps
  function status(){
    run.innerHTML=timer?ic('pause')+'暂停':index===steps().length-1?ic('replay')+'重播':ic('play')+'播放'
  }
  function stop(){clearInterval(timer);timer=null;status()}
  function show(n,animate=true){
    const count=steps().length
    index=clamp(n,count)
    const s=steps()[index]
    for(const b of all('[data-case]',host))b.setAttribute('aria-pressed',String(+b.dataset.case===choice))
    picker.value=String(choice)
    picker.parentNode.dataset.compact=choice>=presetCount?'自选':'案例 '+(choice+1)
    const [content,note]=drawing(s)
    sceneChange($('.scene',host),content,animate)
    $('.step-head strong',host).textContent=s.title
    $('.step-head b',host).textContent=(index+1)+' / '+count
    $('.step-caption>span',host).textContent=note
    $('.step-caption',host).scrollTop=0
    rail.max=count;rail.value=index+1
    prev.disabled=!index;next.disabled=index===count-1
    if(next.disabled)stop()
    status()
  }
  function move(by){stop();show(index+by)}
  function play(){
    if(timer){stop();return}
    pauseOthers(host)
    if(index===steps().length-1)show(0,false)
    timer=setInterval(()=>show(index+1),+speed.value);status()
  }
  function selectCase(n){
    stop();choice=n;show(0,false);$('.scene',host).scrollTo(0,0)
  }
  all('[data-case]',host).forEach(b=>b.onclick=()=>selectCase(+b.dataset.case))
  picker.onchange=()=>selectCase(+picker.value)
  if(data.custom){
    // Keep at most one user case. A rejected input leaves the active frame intact.
    const {prompt,initial,run}=data.custom,slot=presetCount
    const dialog=document.createElement('dialog')
    dialog.className='demo-input'
    dialog.innerHTML=`<form><h3>${esc(data.title)}</h3><label>${esc(prompt)}<input type="text" maxlength="40" autocomplete="off" spellcheck="false"></label><p role="alert"></p><div><button type="button">取消</button><button type="submit" class="primary">从头推演</button></div></form>`
    document.body.append(dialog)
    const field=$('input',dialog),alert=$('[role=alert]',dialog)
    field.value=initial
    $('.try-input',host).onclick=()=>{stop();alert.textContent='';dialog.showModal();field.select()}
    $('button',dialog).onclick=()=>dialog.close()
    $('form',dialog).onsubmit=e=>{
      e.preventDefault()
      let result
      try{result=run(field.value.trim())}
      catch(error){alert.textContent=error.message;field.focus();return}
      if(!data.cases[slot]){
        const b=document.createElement('button')
        b.type='button';b.dataset.case=slot;b.textContent='我的输入';b.onclick=()=>selectCase(slot)
        $('.variants',host).append(b)
        picker.add(new Option(b.textContent,String(slot)))
      }
      data.cases[slot]=result
      dialog.close();selectCase(slot)
    }
  }
  speed.onchange=()=>{if(timer){stop();play()}}
  prev.onclick=()=>move(-1);next.onclick=()=>move(1);run.onclick=play
  rail.oninput=()=>{stop();show(+rail.value-1,false)}
  const controls={move,stop,play,redraw(){sizeControl(host,false);show(index,false)}}
  function launch(){
    if(opener){
      project(data.title,controls,()=>{
        controls.stop()
        opener.focus({preventScroll:true})
        if(location.hash==='#play-'+opener.dataset.watch){
          location.replace('#walk-'+opener.dataset.watch)
          opener.closest('.walk').scrollIntoView({block:'start'})
        }
      })
      stage.append(host);stage.showModal();host.focus()
      return
    }
    const holder=document.createElement('div')
    holder.style.height=host.offsetHeight+'px'
    host.replaceWith(holder)
    project(data.title,controls,()=>{
      holder.replaceWith(host);$('.present',host).focus({preventScroll:true})
    })
    stage.append(host);stage.showModal();host.focus()
  }
  $('.present',host).onclick=launch
  show(0,false)
  if(opener){launch();return}
  players.set(host,{...controls,data})

}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){pauseOthers();presentation?.stop?.()}
})
// The original multi-case demos stay independent of these per-figure walkthroughs.
const sequences=new Map()
if($('#walk-data')){
  for(const w of JSON.parse($('#walk-data').textContent)){
    const wrap=$('#walk-'+w.id),start=$('[data-watch]',wrap),toggle=$('[data-notes]',wrap)
    const steps=w.steps.map(([title,value,note],index)=>({title,note,index,walk:w}))
    sequences.set(w.id,{w,steps})
    const notes=$('ol',wrap)
    const expand=yes=>{
      notes.hidden=!yes
      toggle.textContent=yes?'收起讲解':'展开讲解'
      toggle.setAttribute('aria-expanded',String(yes))
    }
    expand(false)
    toggle.onclick=()=>expand(notes.hidden)
    start.onclick=()=>{
      if(stage.open)return
      const host=document.createElement('div')
      host.className='demo walk-player'
      mount({title:w.title,intro:'',cases:[{label:'逐步图解',steps}]},host,start)
    }
  }
}
// A new deep link can point into the same chapter. Restore any previous
// projector first, including the inline demo it might have borrowed.
function followLink(){
  const hash=location.hash
  if(stage.open){
    if(hash===stageRoute)return
    stage.addEventListener('close',followLink,{once:true})
    stage.close()
    return
  }
  for(const host of players.keys())if(playHash(host)===hash){$('.present',host).click();return}
  if(hash.startsWith('#play-')&&sequences.has(hash.slice(6))){
    $('#walk-'+hash.slice(6)+' [data-watch]').click()
  }
}
window.addEventListener('hashchange',followLink)
window.addEventListener('DOMContentLoaded',followLink)
// Keep the original answer key for printing, reference and script-free reading.
// Only materialise an individual solution on request, including in a slide.
const answerKey=$('article > section > details > ol')
if(answerKey){
  const section=answerKey.closest('section')
  const questions=all(':scope > ol > li',section)
  const answers=Array.from(answerKey.children)
  if(questions.length===answers.length){
    for(const [i,q] of questions.entries()){
      const toggle=document.createElement('button')
      toggle.type='button'
      toggle.dataset.solve=i
      toggle.setAttribute('aria-expanded','false')
      toggle.textContent='查看第 '+(i+1)+' 题解答'
      q.append(toggle)
    }
    document.addEventListener('click',e=>{
      const button=e.target.closest('button[data-solve]')
      if(!button)return
      const n=Number(button.dataset.solve)
      const expand=button.getAttribute('aria-expanded')!=='true'
      button.setAttribute('aria-expanded',String(expand))
      button.textContent=(expand?'收起':'查看')+'第 '+(n+1)+' 题解答'
      if(!expand){
        button.nextElementSibling.remove()
        return
      }
      const solution=document.createElement('div')
      solution.className='one-answer'
      solution.innerHTML=answers[n].innerHTML
      button.after(solution)
    })
  }
}
function openDeck(){
  const slides=[], title=$('.chapter-head h1').innerText.replace('\n','　')
  let section=title,buf=[],length=0
  function flush(){
    if(buf.length)slides.push({label:section,html:buf.join('')})
    buf=[];length=0
  }
  function add(el){
    if(el.matches('h2,.pan-hint'))return
    if(el.matches('.walk')){
      flush()
      const {w,steps}=sequences.get(el.id.slice(5))
      slides.push({label:w.title,html:$('p',el).outerHTML})
      steps.forEach((scene,i)=>slides.push({label:w.title,scene,example:'逐步图解',count:(i+1)+' / '+steps.length}))
      return
    }
    if(players.has(el)){
      flush()
      const lesson=players.get(el).data,c=lesson.cases[0]
      if(c)for(const [i,s] of c.steps.entries())slides.push({
        label:lesson.title,scene:s,count:(i+1)+' / '+c.steps.length,example:c.label
      })
      return
    }
    // Keep the exercise number when a long set of questions or answers is projected.
    if(el.matches('ol')&&el.children.length>1&&(el.textContent.length>215||el.querySelector('[data-solve]')||el===answerKey)){
      if(!(buf.length===1&&buf[0].startsWith('<h3')))flush()
      for(const [i,item] of Array.from(el.children).entries()){
        const list=el.cloneNode(false)
        list.start=el.start+i
        const copy=item.cloneNode(true)
        const button=$('[data-solve]',copy)
        if(button&&button.getAttribute('aria-expanded')==='true'){
          button.nextElementSibling.remove()
          button.setAttribute('aria-expanded','false')
          button.textContent='查看第 '+(i+1)+' 题解答'
        }
        list.append(copy)
        buf.push(list.outerHTML)
        flush()
      }
      return
    }
    if(el.matches('details')){
      flush()
      const prev=section;section=$('summary',el)?.textContent||'练习解答'
      all(':scope > :not(summary)',el).forEach(add);flush();section=prev;return
    }
    if(!el.textContent.trim()&&!el.querySelector('img,svg'))return
    const special=el.matches('.listing,.table-wrap,.relation,.equation')||el.querySelector('.plate')
    const weight=el.textContent.length
    // A short subheading belongs with its first paragraph, table or diagram.
    const headingOnly=buf.length===1&&buf[0].startsWith('<h3')
    if(el.matches('h3')||!headingOnly&&(special||length+weight>215))flush()
    buf.push(el.outerHTML); length+=weight
    if(special)flush()
  }
  for(const block of all('article > section')){
    section=block.dataset.label==='开篇'?title:block.dataset.label
    for(const el of block.children)add(el)
    flush()
  }
  let page=0
  function render(n){
    const zoomed=!!$('.slide-demo.magnified',stage)
    page=clamp(n,slides.length)
    const s=slides[page],area=$('.slide-box')
    if(s.scene){
      const [content,note]=drawing(s.scene)
      const previous=$('.scene',area)
      area.innerHTML=`<div class="demo slide-demo"><div class="demo-config"><b>${esc(s.label)} · ${esc(s.example)}</b>${zoomControl}</div><div class="scene" tabindex="0"></div><div class="step-caption"><div class="step-head"><strong>${esc(s.scene.title)}</strong><b>${s.count}</b></div><span>${esc(note)}</span></div></div>`
      if(previous) $('.scene',area).replaceWith(previous)
      sceneChange($('.scene',area),content.replaceAll('frame-', 'deck-frame-'),!!s.scene.walk||content.includes('data-plot="lesson"'))
      if(zoomed)sizeControl($('.demo',area),true)
    }else{
      area.innerHTML=`<div class="slide"><h2>${esc(s.label)}</h2>${s.html}</div>`
      all('[id]',area).forEach(el=>{if(!el.closest('svg'))el.removeAttribute('id')})
    }
    area.scrollTop=0
    $('[data-page]',stage).textContent=(page+1)+' / '+slides.length
    $('[data-prev]',stage).disabled=page===0
    $('[data-next]',stage).disabled=page===slides.length-1
    $('[data-pick]',stage).value=page+1
  }
  const move=by=>render(page+by)
  project(title,{move,redraw(){if(slides[page].scene)render(page)}})
  stage.insertAdjacentHTML('beforeend',`<div class="slide-box" tabindex="0" aria-live="polite"></div>
    <div class="stage-bottom"><span>← → 翻页　·　Esc 退出</span><input aria-label="跳转到页码" data-pick type="range" min="1" max="${slides.length}"><div class="stage-tools">${button('prev','上一页','back')}<b data-page></b>${button('next','下一页','next',true)}</div></div>`)
  $('[data-prev]',stage).onclick=()=>move(-1)
  $('[data-next]',stage).onclick=()=>move(1)
  $('[data-pick]',stage).oninput=e=>render(+e.target.value-1)
  render(0);stage.showModal();$('.slide-box').focus()
}
if($('[data-deck]'))$('[data-deck]').onclick=openDeck
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing||e.defaultPrevented)return
  if(viewer.open||jump.open||$('.demo-input[open]'))return
  if(e.key==='Escape'&&stage.open){e.preventDefault();stage.close();return}
  if(e.target.matches('input,textarea,select,[contenteditable=true]'))return
  if(!document.querySelector('dialog[open]')&&e.key==='/'){e.preventDefault();$('[data-search]').click();return}
  const current=stage.open?presentation:players.get(e.target.closest('.demo'))
  if(!current)return
  const offset={ArrowLeft:-1,ArrowRight:1,PageUp:-1,PageDown:1,Home:-1e6,End:1e6}[e.key]
  if(offset){e.preventDefault();current.move(offset)}
  if(e.key===' '&&(current.play&&stage.open||!e.target.closest('button'))){
    e.preventDefault()
    if(current.play)current.play();else current.move(1)
  }
})
})()
