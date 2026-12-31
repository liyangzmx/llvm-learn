// This renderer runs in Node for print and directly in the offline reader for playback.
;(function(root){
  'use strict'
  const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  const colors={paper:'#fffefa',panel:'#f0f5f4',rule:'#cddbd9',ink:'#213748',muted:'#4f6372',teal:'#146d66',accent:'#b84314',tint:'#fff0e3'}
  const font='system-ui, PingFang SC, Microsoft YaHei, Noto Sans CJK SC, sans-serif'
  const sizeOf=(s,size,limit)=>Math.min(size,Math.floor(limit/Math.max(1,[...s].reduce((n,c)=>n+(/^[ -~]$/.test(c)?0.62:1),0))))
  function render(lesson,index,compact=false,print=false){
    const {id,title,steps,frames}=lesson,step=steps[index],last=steps.length
    const name='v'+id+(print?'p':'s')
    const W=compact?400:760,H=compact?426:404
    const c=k=>print?colors[k]:'var(--'+k+')'
    const ink=on=>c(on?'accent':'ink')
    const desc=print?steps.map(([t,v])=>t+'，'+v).join('。')+'。':step.join('。')
    let out=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="${name}-title ${name}-desc" font-family="${print?font.replace('system-ui','Arial'):font}">
<title id="${name}-title">${escape(title)}</title>
<desc id="${name}-desc">${escape(desc)}</desc>
<defs>`
    for(const on of [false,true])out+=`<marker id="${name}-${+on}" viewBox="0 0 10 10" markerUnits="userSpaceOnUse" markerWidth="${on?10:8}" markerHeight="${on?10:8}" refX="9.5" refY="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="${ink(on)}"/></marker>`
    out+='</defs>\n'
    const frame=(x,y,w,h,r,bg,border='rule',stroke=1.4)=>{
      out+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c(bg)}" stroke="${c(border)}" stroke-width="${stroke}"/>\n`
    }
    // Keep the static atlas to two font weights. Numerous embedded variable
    // font instances can make Chromium fail to print the full collection.
    function text(x,y,value,size=16,color='ink',anchor='middle',weight=540,limit=0){
      if(print)weight=value===title?600:400
      const lines=String(value).split('\n')
      for(const [j,s] of lines.entries()){
        if(!s)continue
        const px=limit?sizeOf(s,size,limit):size
        const base=y+(j-(lines.length-1)/2)*size*1.25
        out+=`<text x="${x}" y="${base}" dy=".34em" style="fill:${c(color)}" font-size="${px}" text-anchor="${anchor}" font-weight="${weight}">${escape(s)}</text>\n`
      }
    }
    function path(d,active=false,dashed=false,arrow=true){
      out+=`<path d="${escape(d)}" stroke="${ink(active)}" stroke-width="${active?3:1.7}" fill="none" stroke-linecap="round" stroke-linejoin="round"${dashed?' stroke-dasharray="5 5"':''}${arrow?' marker-end="url(#'+name+'-'+Number(!!active)+')"':''}/>\n`
    }
    const g={
      text,path,
      line:(x,y,u,v,a,d)=>path('M'+x+' '+y+'L'+u+' '+v,a,d,false),
      arrow:(x,y,u,v,a,d)=>path('M'+x+' '+y+'L'+u+' '+v,a,d,true),
      rect:(x,y,w,h,a)=>frame(x,y,w,h,6,a?'tint':'panel',a?'accent':'muted',a?2.6:1.4),
      box(x,y,w,h,s,a=false,size=16){
        g.rect(x-w/2,y-h/2,w,h,a)
        text(x,y,s,size,a?'accent':'ink','middle',a?720:570,w-7)
      },
      dot(x,y,r,s,a=false,accept=false,size=16){
        out+=`<circle cx="${x}" cy="${y}" r="${r}" fill="${c(a?'tint':'paper')}" stroke="${ink(a)}" stroke-width="${a?3:1.7}"/>`
        if(accept)out+=`<circle cx="${x}" cy="${y}" r="${r-4}" fill="none" stroke="${ink(a)}" stroke-width="1.4"/>`
        text(x,y,s,size,a?'accent':'ink','middle',700,2*r-(accept?11:4))
      }
    }
    if(!compact){
      frame(1,1,W-2,H-2,12,'paper')
      frame(19,17,4,22,2,'accent','accent',0)
      text(35,28,title,20,'ink','start',720,590)
      text(738,28,print?'读图顺序 ↓':(index+1)+' / '+last,16,'teal','end',640)
      out+=`<path d="M18 52H742 M430 67V385" stroke="${c('rule')}"/>`
    }
    out+=compact?'<g data-plot="">':'<g data-plot="" transform="translate(14 57)">'
    for(const [method,...args] of frames[index])g[method](...args)
    out+='</g>\n'
    if(compact){
      frame(7,348,386,70,9,'panel')
      text(30,383,index+1,22,'accent','middle',730)
      text(58,367,step[0],16,'muted','start',600,316)
      text(58,395,step[1],19,'ink','start',720,316)
    }else{
      const gap=Math.min(78,332/last),start=224-(last-1)*gap/2
      out+=`<path d="M466 ${start}v${gap*(last-1)}" stroke="${c('rule')}" stroke-width="2"/>`
      steps.forEach(([label,value],i)=>{
        const y=start+i*gap,active=i===index,future=i>index
        if(active)frame(443,y-gap/2+2,303,gap-4,9,'tint','accent',1.3)
        out+=`<circle cx="466" cy="${y}" r="13" stroke="${c(active?'accent':future?'rule':'teal')}" fill="${c(active?'accent':'paper')}" stroke-width="1.6"/>`
        text(466,y,i+1,15,active?'paper':future?'muted':'teal','middle',700)
        text(495,y-(future?0:11),label,16,active?'accent':'muted','start',600,239)
        if(!future)text(495,y+11,value,18,active?'accent':'ink','start',710,239)
      })
    }
    return out+'</svg>'
  }
  if(typeof module==='object'&&module.exports)module.exports=render
  else root.drawSequence=render
})(globalThis)
