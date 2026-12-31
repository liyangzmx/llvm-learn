window.paperLab('evidence',[
  ['代码变化',[['ok','原来的赋值'],['typo','右边的 sum 少了 m'],['close','漏掉右方括号']]]
],({strip,row,cells,quiz,end},mode)=>{
  const rhs=mode==='typo'?'su':'sum',close=mode!=='close'
  const board=strip('int sum, i, a[4]','没有其他声明或宏')+
    row('赋值','sum = '+rhs+' + a[i'+(close?']':'')+';')
  quiz(board,'只按拼写切词，能认出几个标识符词素？重复也算。',4,[2,3,4,5],
    '两处普通名字加上 a 和 i，合计四次。','su 也是合法拼写。这里还不查它是否声明过。')
  const parts=board+cells(['sum',rhs,'a','i'])
  quiz(parts,'按本章的分层模型，最早在哪一步遇到问题？',
    !close?'parse':rhs==='su'?'names':'ok',
    [['scan','切词'],['parse','组织语法结构'],['names','查声明'],['ok','这三步均可通过']],
    !close?'分号到来时还没闭合下标。':rhs==='su'?'查声明时才知道没有 su。':'两个 sum 指向同一声明。',
    '先看括号是否齐全，再从已给声明里找每个名字。这里只看这条语句本身。')
  if(mode==='ok')quiz(parts,'哪几处要读出已有的整数值？',
    ['right','index','element'],[['left','左边作为目的的 sum'],['right','右边的 sum'],['index','i'],['element','a[i]']],
    '先用 i 找到元素，再把它和旧和相加。','左边只指明把结果放到哪里。')
  end(parts,!close?'缺少 ]。':rhs==='su'?'名字 su 未声明。':'写回目的与取值来源已经分清。',
    '实际前端可以边分析边查名字。通过这些静态检查也不能保证运行时 i 在界内。')
})
