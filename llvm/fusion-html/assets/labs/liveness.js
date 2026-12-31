window.paperLab('liveness',[
  ['D 的结尾',[['xz','return x + z'],['z','return z']]],
  ['B 的赋值',[['x','x = x + 1'],['b','x = b + 1']]]
],({strip,row,bag,cells,ask,end},ret,rhs)=>{
  const outs={},ins={},names=['a','b','c','x','y','z']
  const info={
    D:['z = a + b，再返回 '+(ret==='xz'?'x + z':'z'),'z',ret==='xz'?'abx':'ab',''],
    B:['x = '+rhs+' + 1','x',rhs,'D'],
    C:['y = a + b','y','ab','D'],
    A:['x = a + b，按 c 分支','x','abc','BC']
  }
  const board=k=>strip('A → B 或 C','B、C → D')+Object.entries(info).map(([u,[stmt]])=>row(u+'　'+stmt,ins[u]?bag(ins[u]):'？',u===k)).join('')
  for(const [k,[,def,use,succ]] of Object.entries(info)){
    outs[k]=names.filter(x=>[...succ].some(t=>ins[t].includes(x)))
    const live=names.filter(x=>use.includes(x)||x!==def&&outs[k].includes(x))
    ask(board(k)+row('出口 OUT',bag(outs[k])),k+' 入口要保留哪些名字？',live,names,
      '只分析原有指令，暂不删除无用的赋值。上表右侧是已求出的入口集合。',
      '先从出口去掉 '+def+'，再补回本块先读到的 '+[...use].join('、')+'。')
    ins[k]=live
  }
  end(board(),'A 的入口是 '+bag(ins.A)+'。',ins.B.includes('x')?'B 需要旧 x。即使 D 只返回 z，B 仍有一次对旧 x 的使用。':
    'B 先覆盖 x，旧值到这里就结束。再看另一条经过 C 的路，是否还要保留旧 x？')
})
