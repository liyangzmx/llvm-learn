(() => {
  'use strict'
  const {step,text,box,arrow,cells}=window.demoArt
  const binary=x=>x.toString(2).padStart(6,'0')
  function run(x,d){
    let q=0,r=0
    const steps=[],input=[...binary(x)],out=[]
    function record(title,note,i,old,trial){
      const active=i>=0&&i<6,done=i===6
      const left=text(180,15,'被除数 '+x+'　从最高位读起',17)
        +cells(14,44,332,39,input,input.map((_,j)=>j===i?'hot':j<i?'ok':''))
        +(active?arrow(40+i*56,84,180,121,'accent'):'')
        +box(22,123,316,40,active?old+' × 2 + '+input[i]+' = '+trial:done?'六位全部读完':'从余数 0 开始',active?'hot':'',18)
        +text(180,186,active?'放大旧余数，再接一位':'除数固定为 '+d,16,'muted')
        +box(22,206,316,37,active?trial+(trial>=d?' ≥ ':' < ')+d:done?x+' = '+d+' × '+q+' + '+r:'每次最多减一次',active?'hot':'ok',17)
      const right=text(180,15,'商也从最高位开始写',17)
        +cells(14,44,332,39,input.map((_,j)=>out[j]??'·'),i)
        +text(180,111,active?(trial>=d?'够减，写 1':'不够减，写 0'):done?'验算余数范围':'尚未写下商位',17)
        +box(19,132,322,38,active?(trial>=d?trial+' − '+d+' = '+r:'保留 '+trial):done?'0 ≤ '+r+' < '+d:'0 ≤ 旧余数 < '+d,'ok',17)
        +text(89,193,'已写的商',16,'muted')+text(271,193,'新余数',16,'muted')
        +box(14,210,150,34,q,'hot')+box(196,210,150,34,r,'hot')
      steps.push(step(title,note,left,right))
    }
    record('用六轮求 '+x+' 除以 '+d,'设一台小机器没有无符号除法指令。让辅助函数逐位读入，用移位、比较和减法求商。下面的整数都用十进制写，顶排格子用二进制。',-1)
    input.forEach((bit,i)=>{
      const old=r,trial=2*r+Number(bit),digit=trial>=d?1:0
      q=2*q+digit
      r=trial-digit*d
      out.push(digit)
      record('读入 '+bit+'，商的第 '+(i+1)+' 格写 '+digit,'旧余数小于 '+d+'，翻倍再接一位最多是 '+(2*d-1)+'，仍小于两倍除数。因此'+
        (digit?'减去一次 '+d+' 后，余数就回到范围内。':'试出来的 '+trial+' 不够减，直接留给下一步。')+
        '已读部分满足 '+parseInt(input.slice(0,i+1).join(''),2)+' = '+d+' × '+q+' + '+r+'。',i,old,trial)
    })
    record('商 '+q+'，余数 '+r,'乘回去再加余数，正好得到 '+x+'。余数非负且小于除数，两项条件合起来唯一确定了商和余数。六轮是这个教学算法的步数，不能当作实际指令周期。',6)
    return {label:x+' ÷ '+d,steps}
  }
  window.lessonDemo({
    title:'没有除法指令，怎样一位一位写出商',intro:'模拟一个处理六位无符号数的辅助函数。每读入一位，先猜能不能减去除数，再把答案记在商里。',
    cases:[run(29,4),run(6,9),run(63,7)],
    custom:{prompt:'输入被除数 0～63 和除数 1～63，用空格分开。',initial:'42 5',run:value=>{
      const m=/^(\d{1,2})\s+(\d{1,2})$/.exec(value.trim())
      if(!m||+m[1]>63||+m[2]<1||+m[2]>63)throw Error('请按 29 4 的格式输入 0～63 的整数，除数不能为零。')
      return run(+m[1],+m[2])
    }}
  })
})()
