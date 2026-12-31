window.paperLab('generic',[
  ['绑定',[['id','let id y = y'],['keep','let keep y = x'],['mono','函数形参 f，类型 β → β']]],
  ['第二次实参',[['Bool','true'],['Int','5']]]
],({strip,row,cells,quiz,end},mode,second)=>{
  const keep=mode==='keep',mono=mode==='mono',fn=keep?'keep':mono?'f':'id'
  const board=strip('外层 x 的类型为 α','第一次传 3')+
    row(fn+' 的类型',keep?'β → α':'β → β')
  quiz(board,'使用这个名字时，哪些类型变量允许每次换新？',mono?[]:['β'],['α','β'],
    '仅在这里的 let 绑定处泛化不受外层环境约束的变量。','α 属于外层 x。函数形参 f 的 β 也由外层绑定，不能逐次换新。')
  const used=board+row('第一次调用',keep?'Int → α':'Int → Int')
  quiz(used,'第二次调用之前，输入位置还可以重新填吗？',mono?'fixed':'fresh',
    [['fixed','已固定为 Int'],['fresh','另取一个空格']],
    mono?'两次使用的是同一个单态参数。':'量词绑定的 β 在两次使用时各换一次。','区分 let 的类型方案和函数形参的单一类型。')
  const result=mono&&second==='Bool'?'冲突':keep?'α':second
  quiz(used+row('第二次实参',second),'第二次会得到什么？',result,['Int','Bool','α','冲突'],
    '先核对实参，再看箭头右边与哪个变量共用类型。','keep 总是交回 x。传入 true 不会改变 x 的类型。')
  end(used+cells([['第一次结果',keep?'α':'Int'],['第二次结果',result]]),
    result==='冲突'?'Int 与 Bool 冲突。':'两次结果为 '+(keep?'α':'Int')+' 和 '+result+'。',
    keep?'两次返回同一个 x。α 还没确定，但左右两份不能各填各的。':'把第一次和第二次的实参换成不同类型，更容易看出泛化的作用。')
})
