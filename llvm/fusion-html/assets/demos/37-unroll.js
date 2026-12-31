(() => {
  'use strict'
  const {step,text,cells}=window.demoArt
  function run(input){
    const data=input==='-'?[]:[...input].map(Number),n=data.length,steps=[]
    let i=0,s=0,checks=0,tail=0
    function record(title,note,phase,formula=''){
      const end=phase==='done',testing=phase==='test',writing=phase==='write'
      const state=j=>j>=n?'dim':writing&&j===i-1||testing&&j>=i&&j<i+2?'hot':j<i?'ok':''
      const slots=Array.from({length:8},(_,j)=>j)
      function marks(count){
        return cells(7,207,346,33,Array.from({length:9},(_,j)=>j<count?'✓':'·'),count-1,16)
      }
      const left=text(180,15,'原循环，逐项检查 i < '+n,17)
        +cells(7,46,346,41,slots.map(j=>data[j]??'·'),slots.map(j=>j<n&&j<i?'ok':'dim'))
        +text(180,118,'同样处理了前 '+i+' 项',16,'muted')
        +text(180,149,'十进制累积值　'+(Number(data.slice(0,i).join(''))||0),17)
        +text(180,185,end?'含退出判断，共 '+(n+1)+' 次':'完成这几项已用 '+i+' 次判断',16)
        +marks(end?n+1:i)
      const right=text(180,15,'展开两次，先看剩余项够不够',17)
        +[0,2,4,6].map((j,r)=>cells(6+r*89,46,78,41,[data[j]??'·',data[j+1]??'·'],[state(j),state(j+1)])).join('')
        +text(180,117,formula||'i = '+i+'　还剩 '+(n-i)+' 项',17)
        +text(180,149,'s = '+s,17,'ink')
        +text(180,185,'成对判断 '+checks+' 次　单项判断 '+tail+' 次',16)
        +marks(checks+tail)
      steps.push(step(title,note,left,right))
    }
    function consume(label){
      const old=s,v=data[i]
      s=10*s+v
      i++
      record(label+'，接上 '+v,'把已有的 '+old+' 乘十再加 '+v+'。第二项依赖第一项更新后的值，即使展开了也必须保持次序。','write',old+' × 10 + '+v+' = '+s)
    }
    record('让 i 和 s 从 0 起步','目标是把数字按原顺序接起来，点号代表没有数据。左图跟到同样的处理进度，右图把每两项放在一起。下方一个勾算一次条件判断。','init')
    while(n-i>=2){
      checks++
      record('还剩 '+(n-i)+' 项，可以进两步','一次判断就能保证接下来的两个下标 '+i+' 和 '+(i+1)+' 都合法。','test',n+' − '+i+' ≥ 2')
      consume('先取第一项')
      consume('再取第二项')
    }
    checks++
    record('成对循环停止','最后一次失败的成对判断也要计数。现在剩下的项数只能是 0 或 1。','stop',n+' − '+i+' < 2')
    tail++
    record('再查一次单项条件',i<n?'还剩末项，少算它就得不到原来的结果。':'这次没有尾项。即使一开始就是空输入，也会付出这次检查。','test',i+' < '+n+' ？'+(i<n?'是':'否'))
    if(i<n)consume('补齐尾项')
    const change=n+1-checks-tail
    record('得 '+s+'，判断从 '+(n+1)+' 次变成 '+(checks+tail)+' 次',
      '原循环还要做一次退出判断。展开后有 '+Math.floor(n/2)+' 对，再加一次失败的成对判断和一次单项判断。'+
      (change>0?'省下 '+change+' 次条件判断，实际时间还要看机器。':change===0?'这次没有省下判断。':'这次反而多做了一次判断。'),'done')
    return {label:n?input+'（'+n+' 项）':'空输入',steps}
  }
  window.lessonDemo({
    title:'每轮读两项，尾巴怎么办',intro:'用 s ← 10 × s + 下一位 逐个接数字。看两两处理怎样保住原次序，再算上最后一次失败的判断。',
    cases:[run('35124'),run('0123'),run('-')],
    custom:{prompt:'连续输入 1～8 个十进制数字。只写一个短横线 - 代表空输入。',initial:'706',run:value=>{
      const s=value.trim()
      if(!/^(?:[0-9]{1,8}|-)$/.test(s))throw Error('请连续写 1 到 8 个数字，或用 - 表示没有数据。')
      return run(s)
    }}
  })
})()
