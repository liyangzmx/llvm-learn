(() => {
  'use strict'
  const {step,text,box,path,arrow}=window.demoArt
  // This model caches just the immediate dominator. The independent path
  // enumeration below is a teaching oracle, not an extra pass in the trace.
  function paths(graph){
    const routes=[]
    function visit(block,prefix){
      const route=[...prefix,block]
      if(block==='J')routes.push(route)
      else for(const child of graph[block])visit(child,route)
    }
    visit('E',[])
    return routes
  }
  const idom=routes=>routes[0].slice(0,-1).filter(b=>routes.every(p=>p.includes(b))).at(-1)
  function run(label,mode){
    const steps=[],insert=mode==='add'||mode==='bug'
    const graph={E:insert?['A']:['A','B'],A:['J'],B:['J']}
    let cache=null,reads=0,computations=0,folded=false
    function lookup(){
      reads++
      if(!cache){cache=idom(paths(graph));computations++}
      return cache
    }
    function record(title,note,focus,result=''){
      const routes=paths(graph),answer=idom(routes),branch=routes.length===2
      const valid=cache===answer
      let cfg=text(180,16,'函数 F 的控制流',18,'teal','middle',660)
      const side=branch?[88,272]:[88]
      for(const x of side){
        const mid=x===88?156:204
        const hot=focus==='change'&&(x===272||folded)
        const tone=hot?'accent':'muted'
        cfg+=path('M'+mid+' 70 V86 H'+x,tone)+arrow(x,86,x,108,tone)
        cfg+=path('M'+x+' 146 V166 H'+mid,tone)+arrow(mid,166,mid,188,tone)
      }
      cfg+=box(128,34,104,36,'入口 E','',17)
      cfg+=box(16,108,144,38,folded?'A   v = 5':'A   v = 2 + 3',focus==='change'&&folded?'hot':'',17)
      cfg+=box(200,108,144,38,branch?'B   无 v':'无此路径',branch?focus==='change'?'hot':'':'dim',17)
      cfg+=box(128,188,104,36,'汇合 J',focus==='lookup'?'hot':'',17)
      cfg+=text(180,242,'能否在 J 直接用 A 定义的 v？',16,'muted')
      let log=text(8,16,'对照所有实际路径',17,'teal','start',680)
      routes.forEach((p,j)=>{log+=box(8+176*j,40,168,36,p.join(' → '),p.includes('A')?'ok':'hot',17)})
      log+=text(8,104,'实际 idom(J)',17,'ink','start')+box(180,86,172,36,answer,'ok',19)
      log+=text(8,148,'分析缓存',17,'ink','start')+box(180,130,172,36,cache?(valid?cache:cache+' · 已过期'):'空',!cache?'dim':valid?'':'hot',17)
      log+=text(180,186,'查询 '+reads+' 次　分析计算 '+computations+' 次',16,'muted')
      log+=box(8,208,344,40,result||'尚未使用缓存',focus==='error'?'hot':'',17)
      steps.push(step(title,note,cfg,log))
    }
    record('先沿每条边走到 J','只跟踪 J 的直接支配者 idom。上方列出实际路径，供你独立核对。下方才是遍管理器里的缓存，起初还没有值。','start')
    const old=lookup()
    record('首次查询，算出 '+old,'找出每条路径都经过的块，排除 J 本身，其中离 J 最近的是 '+old+'。把这个答案存起来。','lookup','未命中，算出并保存 '+old)
    lookup()
    record('再查一次，无须重算','程序没有改变。第二次请求直接取回 '+old+'，所以查询已经两次，真正计算仍然只有一次。','lookup','命中 '+old)
    if(insert)graph.E.push('B')
    else if(mode==='remove')graph.E.pop()
    else folded=true
    const change=insert?'增加绕行路径':folded?'把 2 + 3 折叠成 5':'删除通往 B 的路径'
    record(change,folded?'只改变 A 里的表达式。J 的两条来路都没有变，旧支配关系仍正确。':(insert?'现在能绕开 A 到 J。':'现在去 J 一定经过 A。')+'先暂停在改写刚结束的时刻，对照旧缓存和实际路径。','change','改写结束，待处理缓存')
    const discard=!folded&&mode!=='bug'
    if(discard)cache=null
    record(discard?'让旧分析失效':folded?'保留支配分析':'反例，误报分析仍有效',
      discard?'这里没有同步更新支配树，于是把旧记录作废。下一遍真正需要时再算。':
      folded?'这次变换保证控制流不变，可以保留支配分析。这份保证并不自动覆盖所有与表达式有关的分析。':
      '故意保留过期的 A。下一次请求仍会命中，命中次数无法证明答案可靠。',mode==='bug'?'error':'policy',discard?'清除旧记录':folded?'保留有效记录':'错误地保留了 A')
    const actual=idom(paths(graph)),cached=lookup()
    const allowed=cached==='A',correct=actual===cached
    if(correct===(mode==='bug'))throw Error('invalidation model')
    record(correct?'查到 '+cached+'，'+(allowed?'可以直接用 v':'不能直接用 v'):'反例，在 B 路径上没有定义 v',
      !correct?'过期缓存称 A 支配 J。沿 E → B → J 走一次，v 从未定义，直接使用会违反 SSA 的支配要求。':
      (discard?'这次重新计算。':'这次直接复用。')+(allowed?'所有到 J 的路径都经过 A，v 的定义可达这次使用。':'沿 E → B → J 会绕开 A。在 J 里直接使用 v 缺少依据。'),
      correct?'lookup':'error',correct?(discard?'重算得到 ':'复用 ')+cached:'错误命中 A，应为 '+actual)
    return {label,steps}
  }
  window.lessonDemo({title:'改动一条边，支配树缓存还可信么',intro:'跟踪一个函数里的三次分析请求。先比较改写前后的路径，再判断应该保留还是作废缓存。最后一例故意作出错误的保留承诺。',
    cases:[run('删除分支','remove'),run('折叠常量','fold'),run('新增分支','add'),run('错误保留','bug')]})
})()
