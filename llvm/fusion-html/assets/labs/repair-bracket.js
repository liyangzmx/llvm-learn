window.paperLab('repair-bracket',[
  ['把 ] 插到',[['i','i 后面'],['zero','0 后面']]],
  ['本轮下标',[['1','1'],['0','0'],['3','3']]]
],({strip,row,cells,quiz,end},mode,index)=>{
  const a=[3,-2,0,5],i=Number(index)
  const board=strip('if (a[i > 0)','只追踪这一轮')+cells(a.map((v,j)=>['a['+j+']',v]),i)
  quiz(board,'哪个符号最早证明下标括号没合上？',')',['i','>','0',')'],
    'i > 0 可以是合法的下标表达式。','扫描到大于号时，比较的结果也可以用作整数下标。')
  const address=mode==='i'?i:Number(i>0)
  const test=board+row('修补后',mode==='i'?'if (a[i] > 0)':'if (a[i > 0])')
  quiz(test,'条件里真正拿来访问数组的是哪个下标？',address,[0,1,2,3],
    mode==='i'?'先读元素，再比较。':'比较写在方括号里，在 C 中会得到 0 或 1。',
    '先算方括号里那一段。')
  const pass=mode==='i'?a[i]>0:a[address]!==0
  quiz(test+row('条件中读出的元素',a[address]),'接下来会执行 sum += a[i] 吗？',pass?'yes':'no',
    [['yes','会'],['no','不会']],
    mode==='i'?'必须是正数。':'直接把元素当条件时，任何非零值都算真。',
    '观察 > 0 是用在元素上，还是已经用在下标上。')
  end(test,'这一轮和的增量为 '+(pass?a[i]:0)+'。','条件用的下标可能变了。加法语句里仍然读 a[i]，在 i 为 1 时比较两种修补。')
})
