window.paperLab('facts',[
  ['x',[3,6].map(v=>[v,v])],['条件 c',[['both','未知'],['skip','已知为 0'],['take','已知为 1']]]
],({strip,row,cells,ask,end},input,cond)=>{
  const a=+input+1,defs=[],values=[]
  if(cond!=='take'){defs.push('d1');values.push(a)}
  if(cond!=='skip'){defs.push('d2');values.push(7)}
  const board=strip('A　d1 写 t = x + 1','U　返回 t + 1')+
    cells([['c = 0',cond==='take'?'不可达':'直达 U'],['c ≠ 0',cond==='skip'?'不可达':'B 中 d2 写 7']])
  ask(board,'哪些定义能把自己的值送到 U？',defs,['d1','d2'],
    '沿每条能走的路只保留最后一次对 t 的写入。','不经过 B 时，A 的定义仍有效。经过 B 时它被覆盖。')
  const step=board+row('可能的定义',defs.join('、'))
  const numbers=[...new Set(values)]
  ask(step,'U 入口的 t 可能是多少？',numbers,[3,4,5,6,7,8],'同一整数出现两次仍只勾一次。','先分别代入 x + 1 和 7，别提前做返回处的加法。')
  const last=step+row('可能的数',numbers.join('、'))
  ask(last,'可以无条件改成 return 8 吗？',numbers.every(v=>v===7)?'yes':'no',[['yes','可以'],['no','不能']],
    '只对选定的 x 和允许的 c 作出判断。','要把“可能等于 7”提升成“一定等于 7”，必须排除每个反例。')
  end(last,'返回值可能是 '+numbers.map(v=>v+1).join('、')+'。',defs.length===2&&numbers.length===1?
    '两条路由不同的赋值提供 t，却恰好都写 7。定义的个数与可能数值的个数可以不同。':'换成 x = 6、c 未知。再比较定义集合和值集合。')
})
