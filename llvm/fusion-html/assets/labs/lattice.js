window.paperLab('lattice',[
  ['规则',[['infer','直接给 x，有 x 则给 y'],['swap','交换 x 和 y'],['keep','照抄原集合']]],
  ['起点',[['0','∅'],['2','{y}'],['1','{x}'],['3','{x, y}']]]
],({strip,row,bag,cells,ask,end},rule,initial)=>{
  const set=k=>['x','y'].filter((_,i)=>k&(1<<i)),seen=[]
  const next=k=>rule==='infer'?1+2*(k&1):rule==='swap'?((k&1)<<1)+(k>>1):k
  const path=()=>seen.map((k,i)=>row('第 '+i+' 轮',bag(set(k)),i===seen.length-1)).join('')
  const board=k=>cells([['x',k&1?'有':'无'],['y',k&2?'有':'无']])+path()
  let k=+initial
  while(!seen.includes(k)){
    seen.push(k)
    const v=next(k)
    ask(board(k),'只看上一轮，新集合里有什么？',set(v),['x','y'],
      '本轮先从一张空纸开始。用旧集合判断规则，不能一边写一边推。',
      rule==='infer'?'x 总有。只有上一轮已有 x 这轮才写 y。':rule==='keep'?'把原来的勾原样抄下来。':'旧 x 决定新 y，旧 y 决定新 x。')
    k=v
  }
  const fixed=seen.at(-1)===k
  seen.push(k)
  ask(path(),'再次遇到旧集合，能否宣布已经稳定？',fixed?'yes':'no',[['yes','能'],['no','不能']],
    '比较最后两行，检查一次 F 是否还会改变集合。','重复出现与连续两次相同有区别。')
  end(path(),fixed?'这个起点到达了不动点。':'进入了长度为 2 的循环。',rule==='swap'?
    '交换保持包含关系，却能在两个互不包含的单元素集合之间来回跳。改从空集出发再试。':
    rule==='keep'?'每个集合都是不动点，但只有空集包含在所有解中。':'从 {y} 出发时第一步会失去 y。单调性比较的是两份可比的输入分别送进 F 后的结果。')
})
