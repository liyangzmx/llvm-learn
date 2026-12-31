(() => {
  'use strict'
  const {box,cells,text,step}=window.demoArt
  function run(input){
    const s=input.trim().toUpperCase()
    if(!/^[01]{4}\s+[0-3]$/.test(s))throw Error('先写四位占用情况，再写一个保留编号，例如 1100 3。')
    const [mask,id]=s.split(/\s+/), reserve=Number(id), names=['R0','R1','R2','R3']
    const steps=[]
    for(let i=0;i<4;i++){
      const status=names.map((_,j)=>i>=2&&j===reserve?'保留':i&&mask[j]==='1'?'活跃':'可用')
      const blocks=status.map(x=>x!=='可用')
      const pairs=[0,2].map(j=>blocks[j]||blocks[j+1])
      const narrow=names.filter((_,j)=>!blocks[j]), wide=['P0','P1'].filter((_,j)=>!pairs[j])
      const left=text(180,21,'同一排存储的两种叫法')+
        cells(17,48,326,44,['P0','P1'],pairs.map(b=>b?'dim':'ok'))+
        cells(17,111,326,44,names,blocks.map(b=>b?'dim':'ok'))+
        cells(17,176,326,44,status,status.map(x=>x===(i===1?'活跃':i===2?'保留':'可用')?'hot':''))
      const right=text(180,20,'候选名单')+
        text(21,60,'窄指令只需一格',17,'ink','start')+
        box(17,80,326,43,narrow.join('、')||'无',i===1?'hot':'')+
        text(21,166,'宽指令需要指定的一对',17,'ink','start')+
        box(17,185,326,43,wide.join('、')||'无',i===3?'hot':'')
      const [title,note]=[
        ['摆好四格','P0 和 R0、R1 共用存储，P1 和 R2、R3 共用存储。每个候选单独考虑，不能把上下两排名额相加。'],
        ['划掉仍有值的格子','从左到右读 '+mask+'，遇到 1 就封住该格。任何覆盖它的宽寄存器也不能整只写入。'],
        ['再留出 R'+id,'目标另有专用，R'+id+' 不能分给当前指令。若刚才已划掉它，候选数不再减少。'],
        ['剩 '+narrow.length+' 只窄寄存器，'+wide.length+' 只宽寄存器',wide.length?'可以选 '+wide[0]+'。选定后，同一时间不能再把它的两半给别的活跃值。':'即使还空着两格，也可能分属不同的对。此时要调整之前的分配，或安排溢出。']
      ][i]
      steps.push(step(title,note,left,right))
    }
    return {label:mask+' 留 R'+id,steps}
  }
  window.lessonDemo({title:'两格都空着，为什么放不下一只宽寄存器？',intro:'在四格教学机器上，R0 和 R1 拼成 P0，R2 和 R3 拼成 P1。改动在用的格子，试着给一条宽指令找位置。',
    cases:['1100 1','0100 2','1110 3'].map(run),custom:{prompt:'从 R0 到 R3 写四位，1 表示已有活跃值。空格后写保留编号 0 到 3。',initial:'0010 3',run}})
})()
