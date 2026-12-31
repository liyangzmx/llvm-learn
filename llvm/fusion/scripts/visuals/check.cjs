// Check all frames in both aspect ratios, including non-final states which are not printed.
'use strict'
const render=require('./draw.js')
const {load}=require('./lessons.cjs')
const lessons=load(process.argv.length>2?process.argv.slice(2):undefined)
;(async()=>{
 const browser=await require('puppeteer-core').launch({executablePath:process.env.CHROME})
 try{
  const page=await browser.newPage()
  const warnings=new Set()
  page.on('console',msg=>{if(msg.type()==='error')warnings.add(msg.text())})
  page.on('pageerror',err=>warnings.add(String(err)))
  let count=0
  for(const lesson of lessons){
    const frames=lesson.steps.flatMap((s,i)=>[render(lesson,i),render(lesson,i,true)])
    count+=frames.length
    await page.setContent('<meta charset="utf-8">'+frames.map(x=>'<div>'+x+'</div>').join(''))
    const issues=await page.evaluate(async()=>{
      await document.fonts.ready
      const out=new Set()
      for(const svg of document.querySelectorAll('svg')){
        const list=[]
        for(const t of svg.querySelectorAll('text')){
          const b=t.getBBox(),r=b.x+b.width,bottom=b.y+b.height
          const plot=t.closest('[data-plot]'),width=plot?400:svg.viewBox.baseVal.width,height=plot?340:svg.viewBox.baseVal.height
          const label=t.textContent
          if(b.x<-.5||b.y<-.5||r>width+.5||bottom>height+.5)out.add('edge '+label+' @'+[b.x,b.y,r,bottom].map(Math.round))
          if(+t.getAttribute('font-size')<12)out.add('small '+label+' '+t.getAttribute('font-size'))
          for(const q of list){
            if(q.plot!==plot)continue
            const dx=Math.min(q.r,r)-Math.max(b.x,q.x),dy=Math.min(q.bottom,bottom)-Math.max(b.y,q.y)
            if(dx>1&&dy>1.5)out.add('overlap '+q.label+' / '+label+' '+Math.round(dx)+'×'+Math.round(dy))
          }
          list.push({x:b.x,y:b.y,r,bottom,plot,label})
        }
      }
      return [...out]
    })
    for(const issue of issues)warnings.add(lesson.id+' '+issue)
  }
  for(const w of warnings)console.log(w)
  console.log(lessons.length+' figures, '+count+' frames, '+warnings.size+' warnings')
  if(warnings.size)process.exitCode=1
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
