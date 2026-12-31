// A lesson records snapshots before each decision. Printed notes and the
// algorithms do not depend on a browser or on the order in which hints are used.
window.paperLab=(id,settings,lesson)=>{
  const text=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const strip=(...xs)=>'<div class="bench-strip">'+xs.map(x=>'<span>'+text(x)+'</span>').join('')+'</div>'
  const row=(a,b,current=false)=>'<div class="bench-row"'+(current?' data-now':'')+'><span>'+text(a)+'</span><b>'+text(b)+'</b></div>'
  const cells=(values,now=-1,cols=values.length)=>'<div class="bench-grid" style="--cols:'+cols+'">'+values.map((v,i)=>{
    const [a,b]=Array.isArray(v)?v:[v]
    return '<div class="bench-cell"'+(i===now?' data-now':'')+'>'+text(a)+(b==null?'':'<small>'+text(b)+'</small>')+'</div>'
  }).join('')+'</div>'
  const bag=xs=>xs.length?'{'+[...xs].join(', ')+'}':'∅'
  // Standard six-block example from chapters 25–33. Dashed edges return to H.
  const graph=(marks={},edges,hot='')=>{
    const xy={E:[38,29],H:[143,29],X:[264,29],T:[143,103],P:[264,103],L:[143,177]}
    const routes={EL:"M38 48V194H95L112 184",EH:'M66 29H111',HX:'M171 29H232',HT:'M143 48V80',TP:'M171 103H232',TL:'M143 122V154',PL:'M264 122V177H175',TX:'M164 84L234 45',PH:'M264 122V157H64V64H116V50',LH:'M115 177H64V63H116V50'}
    if(marks.hideL)delete xy.L
    const normal=['EH','HX','HT','TP','TL','PL','LH']
    const label={'+':'✓','-':'×','?':'?','*':'●'}
    return `<svg class="bench-graph" viewBox="0 0 302 204" role="img" aria-label="${text((edges||normal).map(k=>k[0]+' 到 '+k[1]).join('，')+'。'+Object.entries(marks).filter(([k])=>k in xy).map(([k,v])=>k+label[v]).join(' '))}">
    <defs><marker id="edge-${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10Z" fill="var(--ink)"/></marker></defs>
    ${Object.entries(routes).filter(([k])=>(edges||normal).includes(k)).map(([k,d])=>`<path fill="none" stroke="var(--${k===hot?'accent':'ink'})" stroke-width="${k===hot?3:1.7}" d="${d}" marker-end="url(#edge-${id})" ${(k==='LH'||k==='PH')?'stroke-dasharray="5 3"':''}/>`).join('')}
    ${Object.entries(xy).map(([k,[x,y]])=>{
      const m=marks[k],on=m==='?'||m==='*'||m==='-'
      return `<g transform="translate(${x} ${y})"><rect x="-27" y="-18" width="54" height="36" rx="6" fill="var(--${on?'tint':m?'panel':'paper'})" stroke="var(--${on?'accent':m?'teal':'muted'})" stroke-width="${on?2.6:1.3}" ${m==='-'?'stroke-dasharray="4 2"':''}/><text y="6" font-size="17" text-anchor="middle" fill="var(--ink)">${k}${m?' '+label[m]:''}</text></g>`
    }).join('')}</svg>`
  }
  window.stepLab(id,settings,(...input)=>{
    const result=[]
    function ask(board,ask,answer,options,explain,hint){
      const choices=options.map(o=>Array.isArray(o)?o:[o,o])
      result.push({board,ask,answer,choices,explain,hint})
    }
    // ask supplies context before a decision. quiz deliberately holds the
    // reasoning back until the learner has committed to the right answer.
    let feedback=''
    function quiz(board,question,answer,options,reason,hint){
      const start=Array.isArray(answer)?'可多选。没有符合项就直接核对。':'选一项试试。卡住时可以点提示。'
      ask(board,question,answer,options,feedback||start,hint)
      feedback='上一步　'+reason
    }
    function end(board,ask,explain){
      result.push({board,ask,explain:feedback?feedback+' '+explain:explain})
    }
    lesson({strip,row,cells,bag,graph,ask,quiz,end},...input)
    return result
  })
}
