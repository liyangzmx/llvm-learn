(() => {
  'use strict'
  const {step,text,box,cells}=window.demoArt
  const {draw,pred,nodes,edges}=window.sumGraph
  function run(label,links){
    const steps=[],reached=new Set(['E']),loop=new Set(),stack=[]
    function record(title,note,focus,lit=[]){
      const picture=draw({links,hot:[focus],marked:[...loop],lit,ghost:loop.size?[]:['H']})
      let log=text(180,20,'暂时挡住 H，从 E 能到哪里？',18,'teal')+
        cells(12,44,336,40,nodes,nodes.map(n=>n==='H'?'dim':reached.has(n)?'ok':''))+
        text(180,108,'已到达　'+[...reached].join('、'),17)
      if(loop.size){
        log+=text(180,148,'待查前驱　·　右边是栈顶',16,'muted')
        if(stack.length)log+=cells(64,168,232,36,stack,stack.length-1)
        else log+=text(180,184,'空栈',18,'teal')
        log+=text(180,232,'循环成员　'+[...loop].join('、'),18)
      }else log+=box(8,156,344,56,reached.has('L')?'能绕过 H 到达 L':'能到 L 吗？',reached.has('L')?'hot':'dim')
      steps.push(step(title,note,picture,log))
    }
    record('先检查 L → H','L 能回到 H，还不能证明 H 是进入循环的唯一关口。要问每一条从 E 到 L 的路是否都经过 H。','L',['LH'])
    record('暂时封住箭头尖端','阻止 H 加入可达集合，从入口 E 开始搜。这里只是在做图上的实验，不执行指令。','H')
    for(const v of reached){
      for(const e of links.filter(e=>e[0]===v&&e[1]!=='H')){
        reached.add(e[1])
        record('绕开 H 仍能找到 '+e[1],'沿 '+v+'→'+e[1]+'，从入口发现了一条绕行线路。',e[1],[e])
      }
    }
    if(reached.has('L')){
      record('L → H 不满足回边条件','E→L 就是一条反例路径。即便图上存在 H 到 L 再回 H 的环，H 仍然不支配 L。','L',['EL'])
      record('停止逆向收集','若强行从 L 反查前驱，E 也会被卷进来。这个环有两个入口，不能把 H 指定为唯一的循环头。','H',['EH','EL'])
      return {label,steps}
    }
    record('从 E 无法再向前走','去掉 H 后找不到 L，H 支配 L。现在恢复 H，用 L→H 这条回边构造自然循环。','E')
    loop.add('H');loop.add('L');stack.push('L')
    record('先放入 H 和 L','只把 L 压入待查栈。H 已在集合中，以后再遇见 H 时不去检查它的外部前驱。','L',['LH'])
    while(stack.length){
      const v=stack.pop(),incoming=pred(v,links)
      const add=incoming.filter(p=>!loop.has(p))
      for(const p of add){loop.add(p);stack.push(p)}
      record('弹出 '+v+'，沿入边往回查','前驱为 '+incoming.join('、')+'。'+
        (add.length?'新发现 '+add.join('、')+'，加入集合并压栈。':'都已收集，不再重复压栈。'),v,incoming.map(p=>p+v))
    }
    record('栈空，找到 '+loop.size+' 个成员','入口 E 与出口 X 都不在集合里。'+(links.includes('TL')?'P 不一定每轮都执行，仍属于这条回边的自然循环。':'删掉 T→L 后，必须途经 P 才能回到 H。'),'H',['LH'])
    return {label,steps}
  }
  window.lessonDemo({
    title:'从回跳点倒着圈自然循环',
    intro:'先挡住 H 检查回边，再逆着箭头收集。添一条直达 L 的入口，看看算法应该在哪里停下。',
    cases:[run('可跳过 P',edges),run('每轮经 P',edges.filter(e=>e!=='TL')),run('双入口',[...edges,'EL'])]
  })
})()
