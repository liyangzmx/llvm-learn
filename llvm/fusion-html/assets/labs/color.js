window.paperLab('color',[
  ['冲突图',[['cycle','四环'],['path','带复制的路径'],['merge','合并路径两端']]],
  ['可用寄存器',[['2','两只'],['3','三只']]]
],({strip,row,quiz,end},mode,count)=>{
  const nodes={cycle:['p','q','r','s'],path:['u','v','w','z'],merge:['uz','v','w']}[mode]
  const close=mode!=='path',k=Number(count),regs=Array.from({length:k},(_,i)=>'R'+i)
  const edges=nodes.slice(1).map((b,i)=>[nodes[i],b])
  if(close)edges.push([nodes.at(-1),nodes[0]])
  const assigned={}
  const board=now=>{
    const coords=mode==='path'?[[38,40],[114,40],[190,40],[266,40]]:
      close&&nodes.length===3?[[152,31],[53,114],[251,114]]:[[58,32],[246,32],[246,116],[58,116]]
    const point=n=>coords[nodes.indexOf(n)]
    const lines=edges.map(([a,b])=>`<path d="M${point(a)} L${point(b)}" stroke="var(--ink)" stroke-width="2"/>`)
    const boxes=nodes.map(n=>{
      const [x,y]=point(n),here=n===now,r=assigned[n]
      return `<g transform="translate(${x} ${y})">
        <rect x="-28" y="-24" width="56" height="48" rx="6" stroke="var(--${here?'accent':'ink'})" stroke-width="${here?3:1.6}" fill="var(--${here?'tint':r==='R0'?'teal':r==='R1'?'panel':'paper'})" ${r==='R2'?'stroke-dasharray="5 3"':''}/>
        <text font-size="17" text-anchor="middle" fill="${r==='R0'?'var(--paper)':'var(--ink)'}"><tspan x="0" y="-3">${n}</tspan><tspan x="0" y="16">${r||'？'}</tspan></text></g>`
    })
    return strip('实线两端不能同色',nodes.join(' — ')+(close?' — '+nodes[0]:''))+
      `<svg class="bench-graph" role="img" aria-label="${nodes.map(n=>n+' '+(assigned[n]||'未上色')).join('，')}" viewBox="0 0 304 ${close?148:80}">${lines.join('')}${boxes.join('')}</svg>`+
      row('可用颜色',regs.join('、'))
  }
  quiz(board(), '按度数严格小于 '+k+' 的规则，起初哪些点可以先删？',
    nodes.filter(n=>edges.filter(e=>e.includes(n)).length<k),nodes,
    '度数只数实线邻居。接下来重新从完整的图试着上色。','先数每个点挨着几条边。若没有可以先删的点，就空着核对。')
  let fail=false
  for(const n of nodes){
    const used=edges.filter(e=>e.includes(n)).map(e=>assigned[e.find(v=>v!==n)]).filter(Boolean)
    const free=regs.filter(r=>!used.includes(r))
    quiz(board(n),n+' 可以用哪些颜色？',free,regs,
      free.length?'这一步取可用编号最小的 '+free[0]+'。':'两个已上色的邻居封住了全部选择。',
      '只要没有已上色的邻居占它，就能选。一种也没有就直接核对。')
    if(!free.length){fail=true;break}
    assigned[n]=free[0]
  }
  end(board(),fail?'合并后两色不够。':'每条边的两端都已异色。',
    fail?'三个点互相冲突，换个顺序也至少需要三色。撤销合并再试。':
    mode==='cycle'?'四环可以交替上色。两色时即使第一步没有低度点，也不能立刻断定需要溢出。':
    mode==='path'?'u 与 z 此次颜色不同，复制还要保留。换成合并后的图试试。':'合并消掉了一条复制，也增加了最少需要的颜色数。')
})
