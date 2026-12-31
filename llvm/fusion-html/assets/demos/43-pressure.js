(() => {
  'use strict'
  const {step,box,text,path,arrow}=window.demoArt
  const sign=n=>n>0?'+'+n:String(n)
  const names=values=>values.map(n=>'%'+n).join('、')
  const original=[8,9,10,11,12]

  // All operands are single-assignment, unit-weight names. The store has no register result.
  function instructions(order,short){
    const ops=[
      {def:8, uses:[6,7], label:'%8 ← %6 + %7'},
      {def:9, uses:[2], label:'%9 ← 读 y[1]（经 %2）'},
      {def:10,uses:[8,9],label:'%10 ← %8 × %9'},
      {def:11,uses:short?[8]:[8,6],label:short?'%11 ← %8 + 1':'%11 ← %8 + %6'},
      {def:12,uses:[11,10],label:'%12 ← %11 + %10'}
    ]
    const rows=order.map(id=>ops.find(op=>op.def===id))
    rows.push({def:null,uses:[12,2],label:'存 %12 到 y[2]（经 %2）'})
    const defined=new Set([2,6,7])
    for(const op of rows){
      for(const id of op.uses)if(!defined.has(id))
        throw Error('计算 %'+op.def+' 时还没有 %'+id+'。先排产生 %'+id+' 的那一行。')
      if(op.def!==null)defined.add(op.def)
    }
    return rows
  }

  function program(rows,index){
    let svg=text(180,14,'正向写指令，倒着查需求',18)+arrow(15,242,15,39)
    rows.forEach((op,i)=>{
      const y=34+36*i,current=i===index
      svg+=box(31,y,263,30,op.label,current?'hot':i>index?'ok':'',17)
      if(current||i>index)svg+=text(326,y+15,current?'当前':'已查',16,current?'accent':'teal')
    })
    return svg
  }

  function strip(y,heading,live,changed){
    let svg=text(39,y,heading,17)
    if(!live.size)return svg+box(82,y-17,268,34,'空集','dim',17)
    Array.from(live).sort((a,b)=>a-b).forEach((id,j)=>{
      svg+=box(82+69*j,y-17,61,34,'%'+id,changed.includes(id)?'hot':'',18)
    })
    return svg
  }

  function chart(counts){
    const peak=Math.max(...counts)
    let svg=text(180,17,'从出口倒推到入口',19)
    svg+=path('M6 192H354','rule')
    counts.forEach((n,i)=>{
      const x=27+51*i,y=192-30*n
      if(n)svg+=box(x-18,y,36,192-y,'',n===peak?'hot':'ok')
      svg+=text(x,y-16,n,18,n===peak?'accent':'ink')
      svg+=text(x,212,i===0?'出口':i===6?'入口':i,16)
    })
    return svg+text(180,241,'横轴为已经退过的指令条数',16,'muted')
  }

  function trace(label,order,short=false){
    const rows=instructions(order,short)
    const live=new Set(),counts=[0]
    const steps=[step('从存储之后开始',short?
      '把 %11 改成 %8 加常量 1，改变了原算式。现在 b 只用来算 c。常量直接写在指令里，看看它会怎样改变峰值。':
      '假定每个名字各占一格。%2 是 y 的地址，%6 是 b，%7 是 x[1]。存完就返回，出口不用留下这些值。先猜存储前得有哪两个名字。',
      program(rows,rows.length),strip(45,'出口',live,[])+text(180,113,'存储需要两样东西',19)+
      box(20,149,151,55,'写到哪里？','dim')+box(188,149,151,55,'写入什么？','dim'))]
    for(let i=rows.length-1;i>=0;i--){
      const {def,uses}=rows[i],after=new Set(live)
      const removed=def===null?[]:[def]
      if(def!==null)live.delete(def)
      const kept=uses.filter(id=>live.has(id)),added=uses.filter(id=>!live.has(id))
      for(const id of added)live.add(id)
      const raw=uses.length-removed.length,delta=live.size-after.size
      counts.push(live.size)
      const peak=Math.max(...counts)
      const change=(def===null?'没有寄存器结果':'划掉 %'+def)+(added.length?'，补入 '+names(added):'，不用补入新值')
      const shared=kept.length?names(kept)+' 已在集合里，只算一次':'本次读取的名字都是新加入的'
      let svg=strip(23,'指令后',after,removed)+text(180,66,change,17)+
        strip(108,'指令前',live,added)+text(180,148,shared,17,kept.length?'accent':'muted')+
        path('M6 172H354','rule')
      ;['局部估算','实际变化','当前','峰值'].forEach((name,j)=>{
        const x=4+89*j
        svg+=text(x+42,191,name,16)+box(x,208,84,37,[sign(raw),sign(delta),live.size,peak][j],j===1&&raw!==delta?'hot':'',19)
      })
      const caption=def===null?'存储同时需要结果 %12 和地址 %2。没有寄存器结果可划掉。':
        '只数读写会估成 '+sign(raw)+'。'+change+'。'+(kept.length?shared+'。':'')
      steps.push(step(def===null?'退过存储':'退过产生 %'+def+' 的指令',
        caption+'实际变化 '+sign(delta)+'，当前 '+live.size+'，峰值 '+peak+'。',program(rows,i),svg))
    }
    const peak=Math.max(...counts),times=counts.filter(n=>n===peak).length
    steps.push(step('入口还有 '+live.size+' 个值，峰值 '+peak,
      '从出口到入口，活跃值数依次为 '+counts.join(' → ')+'。共有 '+times+' 处达到峰值。每一处都是指令之间的边界，不代表一个时钟周期。',
      program(rows,-1),chart(counts)))
    return {label,steps}
  }

  window.lessonDemo({
    title:'退过一条指令，压力变了多少',
    intro:'先看谁还要用，再数同时要留的值。比较两种顺序，观察峰值相同的两段代码各有几处最挤。第三例改了算式，用来分辨顺序和用途的影响。',
    cases:[trace('原顺序',original),trace('交换 8 和 9',[9,8,10,11,12]),trace('让 b 提早用完',original,true)],
    custom:{prompt:'按正向次序写 8 到 12 的五个编号，空格分隔，存储固定在最后。末尾可加 +1，把 %11 改为 %8 加常量 1。',initial:'9 8 10 11 12 +1',run:s=>{
      const words=s.trim().split(/\s+/)
      const short=words.at(-1)==='+1'
      if(short)words.pop()
      if(words.length!==5||!original.every(id=>words.includes(String(id))))
        throw Error('8、9、10、11、12 各出现一次，例如 8 11 9 10 12。')
      return trace('自选顺序',words.map(Number),short)
    }}
  })
})()
