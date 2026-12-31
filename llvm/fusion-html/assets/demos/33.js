(() => {
  'use strict'
  const {step,text,box,cells}=window.demoArt
  const {draw,nodes,edges,pred,dominate}=window.sumGraph
  const {dom,parent}=dominate()
  // DF(d) contains y if d dominates a predecessor of y but does not strictly dominate y.
  const frontier=d=>nodes.filter(y=>(d===y||!dom[y].includes(d))&&
    pred(y).some(p=>dom[p].includes(d)))
  function run(name,reverse=false){
    const sum=name==='sum',defs=sum?['E','P']:['E','L']
    const rename=sum?{E:'0',H:'s',P:'added',L:'carry'}:{E:'0',H:'i',L:'next'}
    const queue=defs.slice(),phis=new Set(),inputs={},stack=[],steps=[]
    function record(title,note,current,lit=[],placing=false){
      const left=draw({labels:Object.fromEntries(nodes.map(n=>[n,n+(phis.has(n)?' φ':defs.includes(n)?' 写':'')])),
        hot:[current],marked:[...phis],lit})
      let right=text(180,16,name+(placing?' 的定义块队列':' 的改名栈　·　右边是栈顶'),18,'teal')
      const row=placing?queue:stack
      right+=row.length?cells(12,36,336,36,row,placing?0:row.length-1):
        text(180,52,placing?'队列空，准备改名':'已弹空',17,'muted')
      if(!phis.size){
        right+=text(180,120,'哪些前驱可能送来不同版本？',18)
        right+=text(180,168,'先求支配边界，再检查新定义。',17,'muted')
      }else{
        right+=text(180,96,'φ 所在块与每个前驱的输入',16,'muted')
        Array.from(phis).forEach((block,i)=>{
          const y=120+i*68
          right+=box(12,y,72,52,'φ '+block,'ok')
          pred(block).forEach((from,j)=>{
            const e=from+block
            right+=box(92+j*132,y,124,52,from+' → '+(inputs[e]??'？'),
              lit.includes(e)?'hot':inputs[e]?'':'dim',17)
          })
        })
      }
      steps.push(step(title,note,left,right))
    }
    record('只看 '+name+' 的写入','先标出 '+defs.join('、')+'。每取出一个定义块，检查它的支配边界。这里的候选汇合点都需要这个变量。',null,[],true)
    while(queue.length){
      const d=queue.shift(),df=frontier(d)
      const added=df.filter(y=>!phis.has(y))
      for(const y of added){
        phis.add(y)
        if(!defs.includes(y))queue.push(y)
      }
      record('检查 '+d+' 的支配边界',!df.length?'入口支配其他所有块，这一轮不用放 φ。':
        added.length?'定义的影响在 '+added.join('、')+' 遇上其他来路。放下 φ，把新定义也列入队列。':
        df.join('、')+' 已经有 φ。即使边界包含块自己，也不能反复放置。',d,[],true)
    }
    function visit(n){
      const old=stack.at(-1)
      if(rename[n]!==undefined)stack.push(rename[n])
      const write=edges.filter(e=>e[0]===n&&phis.has(e[1]))
      for(const e of write)inputs[e]=stack.at(-1)
      const action=phis.has(n)?'块首先给 φ 的结果取名 '+rename[n]+'，即使某些输入还空着也能继续。':
        n==='E'?'初值为 0，先把它压栈。':
        rename[n]?'先读取旧版本 '+old+'，再把更新结果 '+rename[n]+' 压栈。':
        n==='X'?(sum?'出口返回栈顶的 '+old+'。':'出口不用再读取 i。'):
        '没有新定义，保留从支配树父亲带来的版本 '+old+'。'
      record('沿支配树进入 '+n,action+(write.length?'沿 '+write.map(e=>e[0]+'→'+e[1]).join('、')+' 填入栈顶。':''),n,write)
      const children=nodes.filter(v=>parent[v]===n)
      if(reverse&&n==='T')children.reverse()
      children.forEach(visit)
      if(rename[n]!==undefined){
        const gone=stack.pop()
        if(n!=='E'&&n!=='H')record('退出 '+n+'，弹掉 '+gone,
          '回到支配树中的父亲，栈顶恢复为 '+stack.at(-1)+'。已写入的 φ 输入格仍然保留。',n)
      }
    }
    visit('E')
    record('核对 '+phis.size+' 个 φ 的全部输入',sum?
      'H 接收 0 和 carry，L 接收 s 和 added。交换 P、L 的访问次序，先空着的格子会变，最后的四份输入不变。':
      'H 接收初值 0 和步进后的 next。T 与 P 都传递同一个 i，L 不必额外放 φ。')
    return {label:name+' · 先访 '+(reverse?'L':'P'),steps}
  }
  window.lessonDemo({
    title:'从赋值位置算到 φ 的每个输入',
    intro:'先用定义块的支配边界找位置，再沿支配树改名。控制流图中的高亮边表示本步给 φ 填入了一个值。',
    cases:[run('sum'),run('sum',true),run('i')]
  })
})()
