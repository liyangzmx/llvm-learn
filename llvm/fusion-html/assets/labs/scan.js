window.paperLab('scan',[
  ['c 的右端',[['6','6　正文题'],['12','12　延长 c']]],
  ['寄存器数',[['2','两只'],['3','三只']]]
],({strip,cells,row,quiz,end},finish,count)=>{
  const items=[['a',0,10],['b',1,4],['c',2,Number(finish)],['d',4,5],['e',6,8]]
  const regs=Array(Number(count)).fill(null),spilled=[]
  const describe=item=>item?item[0]+' ['+item[1]+','+item[2]+')':'空'
  const line=t=>{
    const start=i=>37+20*i
    return `<svg class="bench-graph" role="img" aria-label="${items.map(describe).join('，')}" viewBox="0 0 302 144">
    ${Array.from({length:7},(_,i)=>`<text x="${start(i*2)}" y="14" font-size="14" fill="var(--ink)" text-anchor="middle">${i*2}</text>`).join('')}
    ${items.map(([name,a,b],j)=>{
      const stroke='var(--'+(spilled.includes(name)?'muted':a===t?'accent':'teal')+')'
      return `<g transform="translate(0 ${31+j*24})"><text fill="var(--ink)" x="6" y="5" font-size="16">${name}</text>
        <path d="M${start(a)} 0H${start(b)}" stroke="${stroke}" stroke-width="3" ${spilled.includes(name)?'stroke-dasharray="5 4"':''}/>
        <circle cx="${start(a)}" cy="0" r="4" fill="${stroke}"/>
        <circle cx="${start(b)}" cy="0" r="4" fill="var(--paper)" stroke="${stroke}" stroke-width="2"/></g>`
    }).join('')}
    <path d="M${start(t)} 19V138" stroke="var(--accent)" stroke-width="2" stroke-dasharray="3 3"/></svg>`
  }
  const board=t=>line(t)+strip('位置 '+t,'右端点不占位置')+
    cells(regs.map((v,i)=>['R'+i,describe(v)]))+row('已移出',spilled.join('、')||'无')
  for(const item of items){
    const [name,t]=item
    const start=strip('申请　'+describe(item))
    const ended=regs.filter(v=>v&&v[2]<=t).map(v=>v[0])
    if(regs.some(Boolean))quiz(start+board(t),'哪些旧区间应先归还寄存器？',ended,regs.filter(Boolean).map(v=>v[0]),
      '右端点不大于当前位置就能清退。','检查每一对括号里的最后一个数。没有到期的就直接核对。')
    regs.forEach((v,i)=>{if(v&&v[2]<=t)regs[i]=null})
    let pos=regs.indexOf(null)
    if(pos===-1){
      const all=regs.concat([item]),last=all.reduce((a,b)=>a[2]>b[2]?a:b)
      quiz(start+board(t),'按终点最晚的规则，谁要移到内存？',last[0],all.map(v=>v[0]),
        '这次最大终点为 '+last[2]+'。这里只作分配决定，访存改写另算。','新来的区间也参加比较。')
      spilled.push(last[0])
      if(last===item)continue
      pos=regs.indexOf(last)
    }else{
      quiz(start+board(t),'约定先用最低编号的空位。把 '+name+' 放到哪？',pos,regs.map((_,i)=>[i,'R'+i]),
        '这一步无需驱逐。','先看清退后的格子，最低编号从 0 开始。')
    }
    regs[pos]=item
  }
  end(board(6),'需要另找存放位置的区间有 '+spilled.length+' 个。',spilled.length?
    '移出的是 '+spilled.join('、')+'。换一个 c 的终点，看看是谁失去寄存器。':'这组输入同时在场的区间从未超过三段。')
})
