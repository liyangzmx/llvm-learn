(() => {
  'use strict'
  const {step,text,box,arrow,cells}=window.demoArt
  const nodes=['H','L','X'], names=['i','n','s']
  const succ={H:['L','X'],L:['H'],X:[]}
  // Bit 0 denotes i, bit 1 n, bit 2 s. Read each successor at dequeue time.
  const use={H:3,L:1,X:4},def={H:0,L:1,X:0}
  const show=mask=>names.filter((_,i)=>mask>>i&1).join(',')||'∅'
  function run(order){
    const live={H:0,L:0,X:0}, q=Array.from(order), history=[],steps=[]
    function record(title,note,id,out,before,enqueued){
      let left=text(180,16,'入口活跃集 IN　·　即时写回',18,'teal')
        +cells(8,36,344,36,['块','先读','改写','IN'], -1,16)
      nodes.forEach((v,i)=>{
        const selected=v===id
        left+=cells(8,76+40*i,344,36,[v,show(use[v]),show(def[v]),show(live[v])],
          [selected?'hot':'','','',selected?'hot':live[v]?'ok':''],17)
      })
      left+=text(180,224,id?id+' 的出口需求　'+show(out):'H → L 或 X　　L → H',18)
      let right=text(180,16,'队首在左　·　出队 '+history.length+' 次',18,'teal')
      if(q.length){
        q.forEach((v,i)=>{
          right+=box(12+i*116,40,104,44,v,enqueued===v?'hot':'',20)
        })
      }else right+=box(12,40,336,44,'队列已空 · 稳定','ok')
      right+=text(180,112,id?'处理 '+id+' 时，逐项重算':'下一步从 '+q[0]+' 取第一张纸条')
      if(id){
        right+=box(12,136,132,40,show(before)) + arrow(152,156,204,156)
          +box(212,136,136,40,show(live[id]),live[id]===before?'ok':'hot')
      }else right+=text(180,156,'IN = 先读 ∪ (出口需求 − 改写)',17)
      right+=text(180,200,'处理顺序',16,'muted')
      if(history.length)right+=cells(12,216,336,36,history,history.length-1,17)
      steps.push(step(title,note,left,right))
    }
    record('先把三个块都排进队','出口需求取所有后继入口的并集。新答案写回表中，队列只保存块名。试着猜哪一块最先把 s 带进来。')
    while(q.length){
      const id=q.shift()
      history.push(id)
      const out=succ[id].reduce((bits,v)=>bits|live[v],0), before=live[id]
      live[id]=use[id]|(out&~def[id])
      const changed=live[id]!==before
      const pred=nodes.find(v=>succ[v].includes(id)) // one predecessor per block in this example
      const add=changed&&!q.includes(pred)
      if(add)q.push(pred)
      const rule=id==='H'?'H 合并 L 与 X 的入口，另外还得读取 i、n。':
        id==='L'?'L 先从出口需求删去被覆盖的 i，再为自增读回旧 i。':'X 没有后继，返回语句本身就要读 s。'
      const action=!changed?'入口未变，不用通知前驱。':add?
        '入口有变，把前驱 '+pred+' 放到队尾。':pred+' 已排队，无需再排一次。它出队时会读最新的表。'
      record('取出 '+id+'，'+(q.length?(add?'追加 '+pred:changed?'合并通知':'不必追加'):'工作结束'),
        rule+action+(!q.length?'换一种起始顺序，比较出队次数和最后三格。':''),id,out,before,add&&pred)
    }
    return {label:Array.from(order).join(' → '),steps}
  }
  window.lessonDemo({
    title:'谁需要再次排队',
    intro:'只改变第一次排队的顺序。看 H 何时把 s 传给 L，最后的入口集合会随顺序改变吗？',
    custom:{
      prompt:'从左向右输入初始队列，H、L、X 各写一次',initial:'XLH',
      run:s=>{
        const order=s.toUpperCase().replaceAll(' ','')
        if(!/^[HLX]{3}$/.test(order)||new Set(order).size!==3)
          throw Error('请将 H、L、X 各写一次，例如 LXH。')
        return run(order)
      }
    },
    cases:['HLX','XHL','LHX'].map(run)
  })
})()
