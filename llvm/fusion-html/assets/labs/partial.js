window.paperLab('partial',[
  ['分支变化',[['single','原来的两条分支'],['early','C 还能提前返回'],['changed','B 求完平方后 a 加一']]]
],({strip,row,cells,ask,end},mode)=>{
  const changed=mode==='changed',early=mode==='early',missing=changed?['B','C']:['C']
  const board=strip('a = 2，b = 3','入口按 c 选择 B 或 C')+
    row('B','u = a + b，y = u × u'+(changed?'，a 加一':''))+
    row('C','y = 0'+(early?'，另有早退边':''))+
    row('D','z = (a + b) + y')
  ask(board,'哪些到达 D 的路径缺少当前 a + b？',missing,['B','C'],
    '要求到达 D 时手里握有当前两个操作数的和。','C 没有算过。B 即使算过，也要检查 a 是否又被改写。')
  const c=board+strip('需要补齐的来路　'+missing.join('、'))
  ask(c,early?'只让需要加法的路径付费，C 的和补在哪里？':changed?'此时补齐两条路径再删除 D 中的加法，能减少求和次数吗？':'若只在 C → D 补算，D 还需要什么？',
    early?'edge':changed?'none':'phi',early?[['before','提前返回之前'],['edge','仅在 C → D 的边上']]:
      changed?[['save','能减少'],['none','不能减少']]:[['b','都用 B 的 u'],['phi','按来路取值']],
    early?'C 的另一个出口不会使用 z。':'只数 a + b 这项运算，不计平方和最后加 y 的成本。',
    early?'早退路径不能经过新增的求和。':changed?'B 里的旧和仍要拿去算平方。每条到达 D 的路都要再求一次当前的和。':'检查 B 是否支配 D。')
  const z=changed?31:30
  ask(c,'沿 B 到 D 得到几？',z,[25,30,31,36],
    'y 保留的是 B 刚算出的 25。','D 要加上的数是当前的 a 加 3。')
  end(c+cells([['经 B',z],['经 C',5]]),'到达 D 后分别得到 '+z+'、5。',changed?
    '两条路都缺少可用的和，这次没有部分冗余。若仍复用 B 的旧值，会把 31 算成 30。':
    'B 路的两次求和变一次，C 到 D 仍然一次。合并的是两个来路上的结果。')
})
