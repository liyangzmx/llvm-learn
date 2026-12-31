window.paperLab('sccp',[
  ['入口条件',[['a','k = 2，c 为真'],['b','k = 3，c 为假'],['both','k = 2，另传未知 c']]],
  ['B 写入',[9,7].map(v=>[v,v])]
],({strip,bag,row,cells,ask,end},mode,y)=>{
  const k=mode==='b'?3:2,succ=mode==='both'?['A','B']:mode==='a'?['A']:['B']
  const start=strip('E　按 c 走 A 或 B','k = '+k)+cells([['A','x = k + 5'],['B','y = '+y]])+
    row('J','t = φ(x, y)')+row('t < 8','真去 R，假去 S')
  ask(start,'E 的哪些出边可能执行？',succ,['A','B'],
    mode==='both'?'本组把 c 改成独立的函数输入。k 的值不能决定 c。':'这里 c 就是 k == 2。','不能排除的路径都需要保留。')
  const flow=succ.map(x=>x==='A'?k+5:+y),info=new Set(flow).size===1?flow[0]:'⊤'
  const show=start+row('J 收到',flow.join('、'))
  ask(show,'t 应当记为什么？',info,[7,8,9,'⊥','⊤'],
    '只汇合实际标出的来路。⊥ 是没有值证据，⊤ 表示不能只留一个常量。','相同的两份常量汇合仍然得到它本身。')
  const q=show+row('t',info,true)
  ask(q,'J 必须保留哪些去向？',info==='⊤'?['R','S']:info<8?['R']:['S'],['R','S'],
    'R 返回 t + 1，S 返回 0。','从 ⊤ 推不出比较结果。若有唯一的 t，直接测试 t < 8。')
  end(q,info==='⊤'?'不能据此删掉任一条边。':'可以确定返回 '+(info<8?info+1:0)+'。',
    '换掉 B 写入的常量，比较入口只选 A 和入口两边都能走时的差别。')
})
