(() => {
  const {step,text,cells,box}=window.demoArt
  const names='ABCDE'
  function minimize(label,edges,final){
    const nodes=edges.map((_,i)=>names[i]),steps=[]
    const mark=q=>final.includes(q)
    let blocks=[nodes],rounds=0
    const rank=q=>blocks.findIndex(b=>b.includes(q))+1
    const partition=bs=>bs.map(group=>group.join('')).join(' │ ')
    function record(title,note,keys,after){
      let left=text(180,16,'★ 接受态　　从 A 出发',18,'muted')+cells(4,40,352,28,['状态','a','b','组号'],3,16)
      nodes.forEach((q,i)=>{left+=cells(4,74+i*36,352,30,[(mark(q)?'★ ':'')+q,...edges[i],rank(q)],3,17)})
      let right=text(180,16,keys?'签名 = 两个目标的组号':'从左到右为第 1、2…组',18,'teal')
      if(keys){
        right+=cells(4,44,352,28,nodes,-1,16)+cells(4,78,352,32,keys,-1,16)
      }else right+=text(180,76,'先问空串能否区分它们',18)
      right+=text(180,136,'本轮前　'+partition(blocks),18)+box(4,160,352,44,'本轮后　'+partition(after),'hot',18)
      right+=text(180,232,after.length+' 个等价候选组',16,'muted')
      steps.push(step(title,note,left,right))
    }
    record('只看能否立刻接受','所有状态均可达。先用空串作证，接受态和非接受态一定不能合并。',null,[nodes.filter(q=>!mark(q)),nodes.filter(mark)])
    blocks=[nodes.filter(q=>!mark(q)),nodes.filter(mark)]
    for(;;){
      const keys=edges.map(row=>[...row].map(rank).join(','))
      const after=blocks.flatMap(b=>{
        const parts=new Map()
        for(const q of b){
          const key=keys[names.indexOf(q)]
          if(!parts.has(key))parts.set(key,[])
          parts.get(key).push(q)
        }
        return [...parts.values()]
      })
      const split=blocks.find(b=>new Set(b.map(q=>keys[names.indexOf(q)])).size>1)
      record(split?'拆开 '+split.join('、'):'分组不再变化',
        split?'只比较同组的行。按 a、b 的顺序记下两处目的地的旧组号。签名不同，说明读一个字母就能去不同组。':'每一组的成员对两种输入都走向相同的组，且接受性相同。再读任意长的后缀也无法把它们分开。',keys,after)
      rounds++
      if(!split)break
      blocks=after
    }
    const left=text(180,16,'原状态 → 新状态',18,'teal')+blocks.map((b,i)=>box(12,40+40*i,336,32,b.join('、')+' → '+(i+1),b.length>1?'hot':'ok')).join('')
    const right=text(180,16,'最小 DFA · 初态 '+rank('A'),18,'teal')+cells(8,40,344,28,['新状态','a','b'],-1,16)+
      blocks.map(([q],i)=>cells(8,76+36*i,344,30,[(mark(q)?'★ ':'')+(i+1),...[...edges[names.indexOf(q)]].map(rank)],-1,17)).join('')
    steps.push(step(nodes.length+' 个状态 → '+blocks.length+' 个','每组取一个代表查原表，把目标换成新组号。共做了 '+rounds+' 轮签名比较，含最后一次稳定检查。',left,right))
    return {label,steps}
  }
  window.lessonDemo({title:'DFA 最小化，哪些状态能合并',intro:'从接受性出发逐轮细分。比较只差一条边的两张表，观察原来一样的两行何时被区分。',
    cases:[minimize('可合并',['BC','BD','CD','BD'],'D'),minimize('改一条边',['BC','BD','CC','BD'],'D'),minimize('后缀 abb',['BA','BC','BD','BA'],'D')]})
})()
