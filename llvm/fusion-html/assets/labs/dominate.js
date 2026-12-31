window.paperLab('dominate',[
  ['盖住',['T','P','H','X','L','E'].map(k=>[k,k])]
],({graph,bag,strip,row,ask,end},d)=>{
  const succ={E:'H',H:'TX',T:'PL',P:'L',L:'H',X:''},nodes=Object.keys(succ)
  const paths={},blocked={[d]:'-'}
  let front=d==='E'?[]:['E']
  while(front.length){
    const wave=front
    front=[]
    for(const node of wave){
      paths[node]??=node
      for(const next of succ[node])if(next!==d&&!paths[next]){
        paths[next]=paths[node]+next
        front.push(next)
      }
    }
  }
  const left=nodes.filter(x=>paths[x]),dom=nodes.filter(x=>!paths[x])
  ask(graph(blocked)+strip('从 E 出发，× 不可经过'),'还走得到哪些块？',left,nodes,
    '只要存在一条绕开的路径就勾选。若盖住入口，连第一步也走不了。',
    '沿出边扩展。某个块以前已经到过，就不必再次展开。')
  const marks={...blocked,...Object.fromEntries(left.map(x=>[x,'+']))}
  const board=graph(marks)+strip('✓ 可达　× 盖住','可达 '+bag(left))
  ask(board,d+' 在原图中支配哪些块？',dom,nodes,
    '原图的六个块都可达。问的是支配，包含块自身。','将还能绕过去的块划掉。每条到达 '+d+' 的路径当然也包含 '+d+'。')
  end(board+row('支配集合（列出被支配者）',bag(dom)),d+' 严格支配 '+(dom.length-1)+' 个块。',
    paths.L?'反例路径 '+[...paths.L].join(' → ')+' 不经过 '+d+'，所以它不支配 L。':
      '剩下的路到不了 L。换成盖住 P，看 T 到 L 的直达边能否提供反例。')
})
