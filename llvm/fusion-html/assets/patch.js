// The same six patch sites drive the paper program and the step interpreter.
window.stepLab('patch',[
  ['下标 i',[[4,'4 · 末项之后'],[1,'1 · 负数'],[0,'0 · 正数'],[3,'3 · 正数'],[2,'2 · 零']]],
  ['force',[[1,1],[0,0]]]
],(input,force)=>{
  const i=+input,a=[3,-2,0,5],frames=[],links={},visited=[]
  const code=['若 i < 4','否则跳转','v = a[i]','若 v > 0','否则跳转','若 force ≠ 0','否则跳转','执行动作','继续']
  const patches=[
    [0,2,'左边的下标合法，才能求逻辑与的右边。'],
    [1,5,'下标越界，整个与式为假。还没问逻辑或的右边。'],
    [4,5,'正数测试失败，与式同样为假，还得看 force。'],
    [3,7,'下标合法且元素为正，或式已经为真。'],
    [5,7,'force 为真，进入与第 3 行相同的真出口。'],
    [6,8,'两个备选条件都失败，跳过第 7 行的动作。']
  ]
  const holes=patches.map(p=>p[0])
  const board=pc=>{
    const paths=Object.entries(links).map(([s,t])=>{
      const k=+s,x=[25,52,0,43,18,28,52][k],y=k*32+12,z=t*32+(k===1||k===3?21:11)
      const used=visited.includes(k)&&visited[visited.indexOf(k)+1]===t
      return `<path d="M2 ${y} H${x} V${z} H3 m6 -4 l-6 4 6 4" stroke="var(--${used?'accent':'muted'})" stroke-width="${used?3:1.5}" ${used?'':'stroke-dasharray="4 2"'}/>`
    }).join('')
    return `<div class="bench-strip"><b>(i &lt; 4 &amp;&amp; a[i] &gt; 0) || force</b><span>a = {3, −2, 0, 5}</span></div>
      <div class="patch-list">${code.map((s,k)=>`<div ${pc===k?'data-now':visited.includes(k)?'data-past':''}>
        <span>${k}　${s.replace('<','&lt;')}</span><b>${holes.includes(k)?'→ '+(links[k]??'＿'):''}</b></div>`).join('')}
        <svg viewBox="0 0 56 288" fill="none" aria-hidden="true">${paths}</svg>
      </div><div class="bench-strip">${visited.length?'走过 '+visited.join(' → '):'还需回填 '+holes.filter(s=>links[s]===undefined).length+' 处'}</div>`
  }
  for(const [site,dest,rule] of patches){
    frames.push({board:board(site),ask:`第 ${site} 行应当跳到哪一行？`,answer:dest,
      choices:[2,5,7,8].map(t=>[t,'第 '+t+' 行',t===2&&site===1?'越界时会执行第 2 行。试一下 i = 4，这里没有可读的元素。':rule+' 再看候选行。']),
      explain:`现在给程序连边，必须对所有输入都成立。${[0,3,5].includes(site)?'填条件成立时的去向。':'填上一行条件失败后执行的跳转。'}`,hint:rule})
    links[site]=dest
  }
  let pc=0,v
  while(pc!==8){
    visited.push(pc)
    if(pc===2)v=a[i]
    const branch=pc===0?i<a.length:pc===3?v>0:pc===5?+force!==0:true
    const next=branch&&pc in links?links[pc]:pc+1
    const explain=[`代入 ${i} < 4。`,'上一行的条件失败，执行这条无条件跳转。',`取到 v = ${v}。`,`比较 ${v} 和 0。`,'与式为假。',`当前 force = ${force}。`,'两个条件都未满足。','已经做过一次真分支的动作。'][pc]
    frames.push({board:board(pc),ask:`试跑到第 ${pc} 行，下一行是？`,answer:next,
      choices:[...new Set([pc+1,...Object.values(links)])].sort((a,b)=>a-b).map(k=>[k,k]),
      explain,hint:pc in links?([0,3,5].includes(pc)?'条件成立才走所填的边，失败则顺序落到下一行。':'无条件跳转只看右边的目标。'):'这一行没有跳转，顺着编号往下走。'})
    pc=next
  }
  visited.push(pc)
  frames.push({board:board(pc),ask:`${visited.includes(7)?'执行':'跳过'}动作，读数组 ${visited.includes(2)?1:0} 次。`,
    explain:`${visited.includes(5)?'问过 force。':'整个与式为真，跳过了 force。'}换一组输入可以沿用填好的程序。实线标出实际跳转，虚线是未走的跳转。`})
  return frames
},6)
