window.paperLab('blocks',[
  ['第 5 行为真时',[['L','去 L，跳过本项'],['X','去 X，提前结束']]]
],({strip,graph,row,ask,end},target)=>{
  const ins=['sum = 0','i = 0','若 i ≥ n 去 X','v = a[i]','若 v ≤ 0 去 '+target,'sum += v','i += 1','去 H','返回 sum']
  const line={E:1,H:3,T:4,P:6,L:7,X:9}
  const succ={E:'H',H:'TX',T:'P'+target,P:'L',L:'H',X:''}
  const dirs=Object.keys(line),edges=[]
  // If the only jump to L goes away, instructions 6–8 form a single block.
  if(target==='X'){
    delete line.L; delete succ.L;succ.P='H'
    dirs.splice(dirs.indexOf('L'),1)
  }
  const table=ins.map((s,i)=>row((['','', 'H','','','','L','','X'][i]||'·')+'　'+(i+1),s)).join('')
  ask(table,'选出所有基本块的首行。',Object.values(line),ins.map((_,i)=>i+1),
    '本题只在必要时切开。没有跳转指向的标签也可以放在块内。','先找入口和跳转目标，再找每条跳转的下一行。')
  const board=(k='')=>graph({hideL:target==='X',...(k?{[k]:'?'}:{})},edges,edges.at(-1)??'')+strip(...dirs.map((name,i)=>{
    const lo=line[name],hi=(line[dirs[i+1]]||10)-1
    return name+' '+lo+(hi>lo?'–'+hi:'')
  }))
  for(const [k,s] of Object.entries(succ)){
    const last=(line[dirs[dirs.indexOf(k)+1]]||10)-1
    ask(board(k),k+' 的直接后继有哪些？',[...s],dirs,
      '末行 '+last+'　'+ins[last-1]+'。图上暂时只画已填的边。',
      s.length===2?'条件既能成立，也能失败。':s?'留意无条件跳转和自然接续的区别。':'返回动作把控制交还给调用者。')
    for(const t of s)edges.push(k+t)
  }
  end(board(),dirs.length+' 块，'+edges.length+' 条边。',target==='L'?
    '第 7 行有从第 5 行直接来的路径，所以必须单独开块。换一下第 5 行的目标再切一次。':
    '第 7 行只从第 6 行进入，6 到 8 行合为 P。这里改了程序，遇到非正数会提前退出。')
})
