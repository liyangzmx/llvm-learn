window.paperLab('invalidate',[
  ['这次改写',[['remove','条件恒真，删除 B'],['add','保留两支，改写 A 里的加法'],['bypass','再从入口直达 J']]]
],({strip,row,cells,quiz,end},mode)=>{
  const remove=mode==='remove',same=mode==='add'
  const draw=after=>strip('入口 E','汇合 J')+row('路径一','E → A → J')+
    (after&&remove?'':row('路径二','E → B → J'))+(after&&mode==='bypass'?row('新增','E → J',true):'')
  quiz(draw(false),'修改前，哪些块严格支配 J？',['E'],['E','A','B','J'],
    '从 E 到 J 走两条路，公共部分是 E 和 J。严格支配还要去掉 J。','分别试着绕过 A 和 B。')
  const board=draw(true)+row('原缓存','前驱 A、B，直接支配者 E')
  quiz(board,'改完后，哪些旧数值仍与重算结果相同？',same?['pred','idom']:remove?[]:['idom'],
    [['pred','J 的前驱集合'],['idom','J 的直接支配者']],
    '直接前驱只看最后一条边。直接支配者要找所有路径上离 J 最近的公共点。','删除 B 后只剩一条路径。加直达边则多了一个前驱。')
  quiz(board,'若变换没有更新分析，也没有证明分析仍有效，下一步怎么做？','drop',
    [['drop','使旧缓存失效，按需重算'],['keep','继续复用全部结果']],
    '两个数相同也不能说明整棵树和全部分析都没变。','要保留一份结果，就要能对所声明的范围负责。')
  end(draw(true)+cells([['新前驱',remove?'A':same?'A、B':'A、B、E'],['直接支配者',remove?'A':'E']]),
    remove?'直接支配者改成 A。':'直接支配者仍为 E。',same?
    '若能证明只改算术而不动控制流，可以有依据地保留支配树。':'先核对具体问题，再决定哪些分析结果值得增量更新。')
})
