window.paperLab('hoist',[
  ['原始位置',[['top','每轮开头'],['inside','通过正数测试之后']]],
  ['数组',[['empty','空数组'],['neg','−2，0'],['mixed','−2，5']]]
],({cells,row,strip,ask,end},place,arr)=>{
  const a={empty:[],neg:[-2,0],mixed:[-2,5]}[arr]
  const access=a.flatMap((v,k)=>place==='top'||v>0?[k]:[])
  const board=strip('cutoff = 100 / d','循环中 d 不变')+(a.length?cells(a.map((v,i)=>['下标 '+i,v])):row('n = 0','没有元素'))
  ask(board,'先取 d = 4，哪些轮次做除法？',access,[0,1],
    '按数组下标选择，只标原程序实际执行除法的轮次。','每轮开头不检查正负。若先看正负，只有正数才能走到除法。')
  const count=access.length
  const review=board+row('原程序做除法',count+' 次')+row('只用 n > 0 保护外提',a.length?'1 次':'0 次')
  const verdict=!count&&a.length?'bad':count?'undefined':'same'
  ask(review,'换成 d = 0，再比较这个输入。',verdict,[['bad','外提引入新错误'],['same','两边都不除'],['undefined','原先就会除零']],
    '只在 n > 0 时提前做一次除法。不要在机器上运行除零。','先检查原程序何时求值，再检查保护条件。')
  ask(review,'把所有允许的输入都考虑进来，n > 0 足够吗？',place==='top'?'yes':'no',[['yes','足够'],['no','还不够']],
    '假定数组有效、循环无其他退出、d 在循环中不变。只讨论除法是否会新增错误。','想想有两轮但两个数都不为正，d 又刚好是零的情形。')
  end(review,!a.length?'零轮时，保护挡住了除法。':count?'原本做 '+count+' 次除法。':'原先做零次，外提后却要做一次。',
    place==='top'?'每轮开头都会执行的除法可以用进入循环的条件保护。':'仅凭非空不能保证遇到正数。还可证明 d 非零，或保留首次需要除法时再计算的结构。')
})
