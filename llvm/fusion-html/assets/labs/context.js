window.paperLab('context',[
  ['分析方式',[['merge','所有调用合并'],['split','区分调用点'],['summary','使用返回摘要']]],
  ['传入的地址',[['split','A 传 X，B 传 Y'],['same','都传 X']]]
],({cells,row,strip,bag,ask,end},strategy,source)=>{
  const args=[['X'],[source==='same'?'X':'Y']],union=[...new Set(args.flat())]
  const results=[]
  const board=()=>strip('identity(p) 只做 return p')+
    cells(args.map((s,i)=>[(i?'B':'A')+' 传入',bag(s)]))+row('A 收到',results[0]||'？')+row('B 收到',results[1]||'？')
  for(let i=0;i<2;i++){
    const answer=strategy==='merge'?union:args[i]
    ask(board(),'分析给 '+(i?'B':'A')+' 的返回集合是什么？',answer,['X','Y'],
      {merge:'只有一格形参和一格返回值，两个调用共用。',split:'每处调用都保留自己的形参集合。',summary:'只计算一次规则 F(S) = S，在调用处代入实际的 S。'}[strategy],
      strategy==='merge'?'把两份输入先取并集，统一送回。':'用当前调用点自己的那份集合。')
    results.push(bag(answer))
  }
  end(board(),strategy==='merge'?'合并给出保守答案。':'两处调用的来源可以区分。',
    strategy==='merge'&&source==='split'?'实际从 A 返回的只有 X，分析却不能排除 Y。这是合并带来的额外候选。':'把两个实参改成同一个地址。较粗的办法在这道题上也可以恰好精确。')
})
