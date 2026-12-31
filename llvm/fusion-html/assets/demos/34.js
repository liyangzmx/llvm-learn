(() => {
  'use strict'
  const {step,text,box,cells}=window.demoArt
  function run(bits){
    // This is a four-bit teaching model, so there are no C integer promotions.
    const u=parseInt(bits,2),s=u<8?u:u-16
    const result=['·','·','·','·'],steps=[]
    const signedOK=s<7
    let carry=1
    const verdict=(x,y)=>y+' > '+x+'　'+(y>x?'真':'假')
    function record(title,note,k=-1,done=false){
      const input=Array.from(bits)
      let left=text(180,16,'从最低位加一　·　逐格进位',18,'teal')
        +text(40,64,'原位',16)+cells(80,44,268,40,input,k,20)
        +text(40,116,'加数',16)+cells(80,96,268,40,[0,0,0,1],-1,20)
        +text(40,168,'低位',16)+cells(80,148,268,40,result,k,20)
        +text(180,222,k<0?'先把四位按两种规则读一遍':
          k===0?'最高位向外的进位　'+carry:'向左送出的进位　'+carry,17)
      const after=done?parseInt(result.join(''),2):null
      const signed=after===null?null:after<8?after:after-16
      let right=text(180,20,'比较　x + 1 > x',20,'teal')
        +text(180,60,'无符号　0 到 15　·　x = '+u,18)
        +box(12,80,336,48,done?verdict(u,after):'只留四位',!done?'dim':after>u?'ok':'hot')
        +text(180,164,'有符号　−8 到 7　·　x = '+s,18)
        +box(12,184,336,48,done?(signedOK?verdict(s,signed):'加法越界，不能比较'):'结果必须可表示',
          !done?'dim':signedOK?'ok':'hot')
      steps.push(step(title,note,left,right))
    }
    record('同样四位，读数可以不同','只讨论四位纸上模型。无符号按模 16 回绕，有符号按补码解读且不允许越界。先算加法器的低四位。')
    for(let i=3;i>=0;i--){
      const incoming=carry,total=Number(bits[i])+incoming
      result[i]=total%2
      carry=total>>1
      record('处理从右数第 '+(4-i)+' 位',
        bits[i]+' 加'+(i===3?'上最低位的 ':'上右边进来的 ')+incoming+' 得 '+total+'。本位留下 '+result[i]+
        (i===0?'，最高位之外的进位不在低四位中。':'，向左传 '+carry+'。'),i)
    }
    record('检查能否改成恒真',u===15?'无符号的 15 加一回到 0，推翻了恒真。按有符号读，这次却是 −1 加一得 0。':
      !signedOK?'无符号从 7 到 8。有符号的数学和 8 超出了范围，不能把加法器留下的 1000 当成规定答案。':
      '这一个输入上两种比较都为真。试试 1111，找一组能推翻无符号恒真的输入。',0,true)
    return {label:bits,steps}
  }
  window.lessonDemo({
    title:'用同一台四位加法器检验两种比较',
    intro:'x 加一一定更大吗？逐位追踪进位，再把低四位交给无符号和有符号两种规则分别检查。',
    custom:{
      prompt:'填入恰好四个二进制位，左边是最高位',initial:'0101',
      run:s=>{
        if(!/^[01]{4}$/.test(s))throw Error('只能使用 0 和 1，请填满四位。')
        return run(s)
      }
    },
    cases:['1111','0111','0011','1000'].map(run)
  })
})()
