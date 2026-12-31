window.paperLab('handle',[
  ['剩余输入',[['mul','* v $'],['sub','− v $'],['end','末尾 $']]]
],({strip,row,cells,quiz,end},mode)=>{
  const mul=mode==='mul',op=mul?'*':'−',tail=mode==='end'?'$':op+' v $'
  const board=strip('E → E − T 或 T','T → T * F 或 F','F → v')+row('栈底在左','E − T')+row('剩余输入',tail)
  quiz(board,'现在应该做什么？',mul?'shift':'reduce',[['shift','移进下一个运算符'],['reduce','归约 E − T']],
    mul?'乘法属于当前 T，还没有结束这一项。':'当前 T 不再接乘法，可以归约整个减法。',
    '留意下一枚运算符的优先级和减法的结合方向。')
  if(mode!=='end'){
    const stage=strip('又移进 '+op+' 和 v')+row('栈',mul?'E − T * v':'E − v')
    quiz(stage,'最先归约哪一段？','v',[['v','v → F'],['all','整段变成 E']],
      '最上面的 v 先长成因子。','直接看产生式右部，v 还没有升成 F。')
    quiz(stage+row('现在的栈',mul?'E − T * F':'E − F'),'下一次把哪一段变成 T？',mul?'prod':'single',
      [['prod','T * F'],['single','F']],
      mul?'T * F 合成乘积才把乘法留在这一项里。':'减号右边这一项没有乘法。',
      '只用 F 会不会让星号右边变成了文法不允许的 T？')
  }
  quiz(row('栈 E − T','输入 $'),'归约成 E 时会弹出几个文法符号？',3,[1,2,3],
    '整段取下来，再压入一个 E。','中间的减号也占一个位置。')
  end(board,mode==='end'?'原栈直接归约。':mul?'结构为 v − (v * v)。':'结构为 (v − v) − v。',
    '这里的第一个 E 代表一个 v。栈顶相同，输入开头不同，第一步就可能改变。')
})
