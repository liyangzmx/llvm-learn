(() => {
  'use strict'
  const text=(x,y,label,size=16,color='ink',align='middle',weight=550)=>
    `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${align}" font-weight="${weight}" style="fill:var(--${color})">${label}</text>`
  const rect=(x,y,w,h,fill,line='rule',sw=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="var(--${fill})" stroke="var(--${line})" stroke-width="${sw}"/>`
  function draw(intervals,pos,incoming,regs,spill,small){
    const w=small?390:680,h=small?446:344,dx=(w-116)/12
    const x=t=>90+t*dx, gap=small?45:34, end=65+gap*5
    let g=text(10,22,'位置 '+pos,18,'teal','start',730)
    g+=text(w-12,22,'● 起点计入     ○ 终点归还',15,'muted','end')
    for(let t=0;t<=12;t++){
      g+=text(x(t),51,t,15,t===pos?'accent':'muted')
      g+=`<path d="M${x(t)} 57V${end}" stroke="var(--rule)"/>`
    }
    intervals.forEach((v,i)=>{
      const y=64+gap*(i+.5),r=regs.indexOf(v),newcomer=v===incoming
      const color=newcomer?'accent':r>=0?'teal':'muted'
      const label=spill===v?'栈':r>=0?'R'+r:pos>=v.end?'完':'待'
      g+=text(11,y+5,v.id,19,color,'start',730)+text(39,y+5,label,15,color,'start')
      g+=`<path d="M${x(v.start)} ${y}H${x(v.end)}" stroke="var(--${color})" stroke-width="${r>=0?6:3}" ${spill===v?'stroke-dasharray="6 5"':''}/>
         <circle cx="${x(v.start)}" cy="${y}" r="5" fill="var(--${color})"/>
         <circle cx="${x(v.end)}" cy="${y}" r="5" fill="var(--paper)" stroke="var(--${color})" stroke-width="2"/>`
    })
    g+=`<path d="M${x(pos)} 57V${end}" stroke="var(--accent)" stroke-width="2" stroke-dasharray="3 4"/>`
    const top=end+10, col=(w-16)/(regs.length+1)
    for(const [k,v] of [...regs,spill].entries()){
      const left=8+col*k, selected=v&&v===incoming
      g+=rect(left+3,top,col-6,small?80:61,selected?'tint':'panel',selected?'accent':'rule',selected?2:1)
      g+=text(left+col/2,top+(small?26:22),k===regs.length?'安排到栈':'R'+k,15,'muted')
      g+=text(left+col/2,top+(small?58:46),v?v.id+' · 到 '+v.end:'—',small?17:19,selected?'accent':'ink','middle',720)
    }
    g+=text(w/2,h-14,'粗线在寄存器中，横虚线标出溢出区间',15,'muted')
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="位置 ${pos}。${regs.map((v,i)=>'R'+i+' '+(v?.id||'空')).join('，')}。溢出 ${spill?.id||'无'}">${g}</svg>`
  }
  function scan(label,count,cEnd,newest=false){
    const intervals=[['a',0,10],['b',1,4],['c',2,cEnd],['d',4,5],['e',6,8]].map(([id,start,end])=>({id,start,end}))
    const regs=Array(count).fill(null),steps=[]
    let spill=null
    const render=(pos,v,title,note)=>{
      const args=[intervals,pos,v,regs,spill]
      steps.push({title,note,html:draw(...args,false),portrait:draw(...args,true)})
    }
    for(const v of intervals){
      const p=v.start, expired=[]
      regs.forEach((u,k)=>{
        if(u&&u.end<=p){expired.push(u.id);regs[k]=null}
      })
      if(expired.length)render(p,null,'先收回 '+expired.join('、'),'终点等于当前位置也要收回。现在可以为 '+v.id+' 找位置，不必同时保留已经用完的值。')
      let k=regs.indexOf(null)
      if(k<0){
        const active=[...regs,v]
        render(p,null,'位置 '+p+' 没有空位','把新来的 '+v.id+' 也列入比较。'+active.map(u=>u.id+' 到 '+u.end).join('，')+'。'+(newest?'本次固定让新来的值溢出。':'谁的终点最晚？同终点时让新来的值溢出。'))
        spill=newest?v:active.reduce((a,b)=>a.end>b.end?a:b)
        if(spill===v){
          render(p,v,'新来的 '+v.id+' 自己让位',(newest?'按选定的策略，直接让新值进入栈。':'终点 '+v.end+' 最晚或并列最晚。')+'保留两位原来的使用者。这里先记录溢出决定，用到 '+v.id+' 时还须为重载找位置。')
          continue
        }
        k=regs.indexOf(spill)
      }
      const old=regs[k]
      regs[k]=v
      render(p,v,v.id+' 取得 R'+k,old?'终点最晚的是 '+old.id+'。把它安排到栈，腾出 R'+k+' 给 '+v.id+'。这是编译时的决定，改写后还要为新增的短区间重新分配。':
        '从空位中选编号最小的 R'+k+'。记下 '+v.id+' 的终点 '+v.end+'，到那个位置就可以让别的值使用它。')
    }
    const end=Math.max(...intervals.map(v=>v.end))
    for(const p of [...new Set(intervals.map(v=>v.end).filter(t=>t>6))].sort((a,b)=>a-b)){
      regs.forEach((u,k)=>{if(u&&u.end<=p)regs[k]=null})
      if(p===end)break
      render(p,null,'位置 '+p+'，检查还剩谁',regs.some(Boolean)?
        '归还到期的寄存器。继续保留 '+regs.map((u,k)=>u?u.id+' 在 R'+k+'，到 '+u.end:'').filter(Boolean).join('。')+'。':
        '此时寄存器均已归还。'+spill.id+' 仍在栈中，横虚线还未走完。')
    }
    render(end,null,'位置 '+end+'，全部结束',spill?'原区间中需要另外处理 '+spill.id+'。下方栈栏保留这次决策记录，还要为保存、重载产生的短区间分配位置。':'最多有三个值同时在场。多给一只寄存器，就可以避免这道题里的溢出。')
    if((spill?.id||null)!==(count===3?null:newest||cEnd>=10?'c':'a'))throw Error('Unexpected spill')
    return {label,steps}
  }
  window.lessonDemo({title:'沿时间轴分配寄存器',intro:'竖虚线是当前扫描位置。先看终点，再决定谁让位。把 c 的终点从 6 改到 12，或只增加一只寄存器，比较三次分配。原区间一旦决定溢出，列入栈中另行处理。',
    custom:{prompt:'输入寄存器数（2 或 3）、c 的终点（3～12）和溢出策略（最晚或新来），用空格分隔。',initial:'2 9 最晚',run:s=>{
      const m=/^([23])\s+([3-9]|1[0-2])(?:\s+(最晚|新来))?$/.exec(s)
      if(!m)throw Error('示例为 2 9 最晚。也可填 2 9 新来，比较被放到栈里的值。')
      return scan('自选',+m[1],+m[2],m[3]==='新来')
    }},
    cases:[scan('两只 · c 到 6',2,6),scan('两只 · c 到 12',2,12),scan('三只 · c 到 6',3,6)]})
})()
