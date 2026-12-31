// Two 360 × 256 drawings share a frame. Stack them on a phone without shrinking the lettering.
(() => {
  'use strict'
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const group=(x,y,svg)=>`<g transform="translate(${x} ${y})">${svg}</g>`
  const text=(x,y,value,size=18,color='ink',anchor='middle',weight=550)=>
    `<text x="${x}" y="${y}" dominant-baseline="central" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" style="fill:var(--${color})">${esc(value)}</text>`
  const path=(d,color='muted',width=2,dash='')=>
    `<path d="${d}" fill="none" stroke="var(--${color})" stroke-width="${width}" stroke-linejoin="round"${dash?' stroke-dasharray="'+dash+'"':''}/>`
  function arrow(x1,y1,x2,y2,color='muted'){
    const angle=Math.atan2(y2-y1,x2-x1),dx=Math.cos(angle),dy=Math.sin(angle)
    return path(`M${x1} ${y1} L${x2-4*dx} ${y2-4*dy}`,color)+
      `<polygon points="0,0 -9,-5 -9,5" fill="var(--${color})" transform="translate(${x2} ${y2}) rotate(${angle*180/Math.PI})"/>`
  }
  function box(x,y,w,h,label='',tone='',size=18){
    const hot=tone==='hot',ok=tone==='ok',dim=tone==='dim'
    const ink=hot?'accent':ok?'teal':dim?'muted':'ink'
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="var(--${hot?'tint':ok||dim?'paper':'panel'})" stroke="var(--${hot||ok||dim?ink:'rule'})" stroke-width="${hot?3:ok?2:1.5}"${dim?' stroke-dasharray="5 4"':''}/>`+
      (label===''?'':text(x+w/2,y+h/2,label,size,ink,'middle',hot?720:550))
  }
  function cells(x,y,w,h,values,active=-1,size=18){
    const pitch=(w+4)/values.length
    return values.map((v,i)=>box(x+pitch*i,y,pitch-4,h,v,Array.isArray(active)?active[i]:i===active?'hot':'',size)).join('')
  }
  let serial=0
  function step(title,note,left,right){
    const id='frame-'+(++serial)
    function draw(tall){
      const k=id+(tall?'-t':'-w')
      const layout=tall?'384 560':'768 280'
      const rule=tall?'M12 280H372':'M384 12V268'
      return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="${k}-title ${k}-desc" data-plot="lesson" viewBox="0 0 ${layout}"><title id="${k}-title">${esc(title)}</title><desc id="${k}-desc">${esc(note)}</desc>`+
        path(rule,'rule',1.5)+group(12,12,left)+group(tall?12:396,tall?292:12,right)+'</svg>'
    }
    return {title,note,html:draw(false),portrait:draw(true)}
  }
  window.demoArt={step,text,box,path,arrow,cells,group,esc}
})()
