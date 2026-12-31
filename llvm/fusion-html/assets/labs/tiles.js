window.paperLab('tiles',[
  ['代价表',[['book','正文的机器'],['slow','索引加载 I 涨到 4'],['tie','整树 X 降到 3'],['cheap','整树 X 降到 2']]]
],({strip,row,cells,quiz,end},mode)=>{
  const price={S:1,A:1,L:2,I:mode==='slow'?4:2,P:1,M:2,X:({tie:3,cheap:2})[mode]||5}
  const cost=path=>[...path].reduce((s,p)=>s+price[p],0)
  const board=strip('s + load(a + (i << 2))')+cells(Object.entries(price),-1,4)+row('S 移位，A 算地址','L 普通读，I 索引读')+row('P 相加，M 读后加','X 包办整棵树')
  const load=['SAL','I'],bestLoad=Math.min(...load.map(cost))
  quiz(board,'只求读出的元素，最低代价是多少？',bestLoad,[1,2,3,4,5],
    '普通读还得算地址。比较 1 + 1 + 2 和 '+price.I+'。','先遮住树根的加法。在读数这一步，S、A、L 可以由 I 全部包办。')
  const paths=['SALP','IP','SAM','X'],best=Math.min(...paths.map(cost))
  const wins=paths.filter(p=>cost(p)===best)
  quiz(board+row('读出元素最低成本',bestLoad),'圈出所有达到整棵树最低成本的切法。',wins,paths,
    '按字母逐项相加。M 自带读数，仍需 S 和 A。','可以在读出的结果上加 P，也可以让加法直接吃进内存操作数。留意并列。')
  end(board+cells(paths.map(p=>[p,cost(p)]),-1,4),'最低代价 '+best+'，选 '+wins.join(' 或 ')+'。',
    wins.length>1?'总代价相同。还可以继续比较寄存器需求。':'一条指令能覆盖几个节点和它的代价是两件事。换张价目表再算。')
})
