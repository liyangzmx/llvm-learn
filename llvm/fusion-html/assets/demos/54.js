(() => {
  'use strict'
  const {box,cells,text,arrow,step}=window.demoArt
  function run(input){
    const s=input.trim().toUpperCase()
    if(!/^[IB]{2}$/.test(s))throw Error('请填两次使用要求的类型，例如 IB。I 表示整数，B 表示布尔。')
    const [a,b]=[...s].map(c=>c==='I'?'Int':'Bool'), clash=a!==b, steps=[]
    for(let i=0;i<4;i++){
      const left=text(180,22,'let id = λx.x',21)+text(180,59,'每次使用都能取新实例',17)+
        box(67,84,226,38,'∀α. α → α',i===0?'hot':'')+
        arrow(155,123,92,157)+arrow(205,123,267,157)+
        cells(13,162,334,46,[i?a+' → '+a:'β → β',i>=2?b+' → '+b:'γ → γ'],i-1,16)+
        text(180,233,i===3?'两次要求都满足':'β 和 γ 可以不同',16,'teal')
      const right=text(180,22,'λf. … f … f …',21)+text(180,59,'同一个单态参数 f',17)+
        box(67,84,226,38,i?a+' → ρ':'δ → ρ',i===1?'hot':'')+
        arrow(155,123,92,157)+arrow(205,123,267,157)+
        cells(13,162,334,46,[i?'δ = '+a:'第一处',i>=2?'δ = '+b:'第二处'],i===2?1:-1,16)+
        text(180,233,i===3?(clash?'同一 δ 不能取两种类型':'两次约束相容'):'两处共用 δ',16,i===3&&clash?'accent':'ink')
      const [title,note]=[
        ['先找能换名的变量','在纯函数的简单类型系统里，恒等函数没有捕获外层变量，可以泛化。右边假定 f 是普通函数形参，结果类型记为 ρ。'],
        ['第一次传入 '+a,'左边只固定 β，右边则把 f 的参数 δ 固定为 '+a+'。观察第二处是不是也必须用这个类型。'],
        ['第二次传入 '+b,'左边新开的 γ 可以取 '+b+'。右边必须把第二个要求加在原来那个 δ 上。'],
        [clash?'只有 let 的两次调用相容':'两边都相容','左边返回一对 '+a+' 和 '+b+'。'+(clash?'右边的同一形参无法同时接收整数和布尔值。':'右边两次返回的类型都是 ρ，尚不能断定它就是实参的类型。')]
      ][i]
      steps.push(step(title,note,left,right))
    }
    return {label:a+'、'+b,steps}
  }
  window.lessonDemo({title:'第二次调用可以换类型吗？',intro:'同样是调用两次，对照 let 绑定的恒等函数与普通函数形参。用整数 1 或布尔值 true 分别做两次实参。',
    cases:['IB','II','BI'].map(run),custom:{prompt:'依次用 I 或 B 表示两次传入的类型，例如 BI。',initial:'BB',run}})
})()
