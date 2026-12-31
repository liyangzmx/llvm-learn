window.paperLab('dispatch',[
  ['实际对象',[['Disk','Disk'],['Shape','Shape']]],
  ['经 Shape 调用',[['score','score'],['draw','draw']]],
  ['子类方法表',[['keep','保留槽号'],['move','误把 scale 插在最前']]]
],({strip,row,cells,quiz,end},type,method,layout)=>{
  const base=['Shape.score','Shape.draw'],good=['Disk.score','Shape.draw','Disk.scale']
  const child=layout==='keep'?good:[good[2],...good.slice(0,2)]
  const slot=method==='score'?0:1
  const tables=strip('静态类型 Shape','接收者 '+type)+row('Shape 的两槽',base.join('、'))
  quiz(tables,'调用点为 '+method+' 记下哪个槽号？',slot,[0,1,2],
    '调用点按静态接口确定编号。','从 0 开始按父类的既定次序编号。')
  const board=tables+row('子类 Disk','方法表')+cells(child.map((f,i)=>['槽 '+i,f]))
  quiz(board,'取哪张表的第 '+slot+' 槽？',type,['Shape','Disk'],
    '先从实际对象取得表地址。','调用者不清楚子类还提供哪些新功能。对象自己带着表指针。')
  const found=(type==='Shape'?base:child)[slot],want=(type==='Shape'?base:good)[slot]
  quiz(board,'这个槽里实际存放的是哪个入口？',found,[...new Set(base.concat(child))],
    '机器按位置取入口，不会逐个比较方法名。','只读选中表的这个位置。即使布局有错，编号也不会自动修正。')
  end(board+row('约定应到达',want),found===want?'正确到达 '+found+'。':'错误指向 '+found+'。',
    found===want?'换一个接收者，区分继承和重写。':'先停在查表这一步。接口可能不相容，不能继续把参数交给错误入口。')
})
