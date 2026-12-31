window.paperLab('balance',[
  ['输入',[['pair','(())()'],['prefix','())('],['open','(()'],['empty','空串']]]
],({strip,row,cells,quiz,end},mode)=>{
  const s={pair:'(())()',prefix:'())(',open:'(()',empty:''}[mode]
  const board=i=>strip('规则 S → ( S ) S 或 ε')+
    (s?cells([...s].map((v,p)=>[v,p]),i):row('输入','空串'))+row('尚未闭合',depth)
  let depth=0,early=false
  for(let i=0;i<s.length;i++){
    const next=depth+(s[i]==='('?1:-1)
    quiz(board(i),'读这一格后，还有几层没关？',next,[[-1,'多出右括号'],0,1,2,3],
      next<0?'右括号找不到可以配对的左括号。':'读左括号多一层，读右括号少一层。',
      '从左往右配对，不能用后面的左括号补救这里的右括号。')
    if(next<0){early=true;break}
    depth=next
  }
  const ok=!early&&!depth
  const last=board(-1)+strip(early?'出现了多余的右括号':'输入读完')
  quiz(last,'整个串可以由规则生成吗？',ok?'yes':'no',[['yes','可以'],['no','不可以']],
    '每个前缀都不能多出右括号，读完还要恰好关完。','空串可用一次 ε 产生。')
  end(last,ok?'括号匹配成功。':early?'某个前缀已经失败。':'还缺 '+depth+' 个右括号。',
    '只检查总数相同会错收 ())(。这种单一种类的括号可以用一个计数器跟踪深度。')
})
