(() => {
  'use strict'
  const {step,text,box,arrow,cells}=window.demoArt
  function run(label,cond,update){
    const steps=[]
    const a=2,b=3,initial=a+b,u=cond?initial:null,y=cond?u*u:0
    const current=update?a+1:a,need=current+b
    const reusable=u!==null&&!update
    const answer=need+y,naive=u===null?null:u+y
    const cost=Number(cond)+1
    function record(title,note,stage){
      const on=arm=>cond===arm?'accent':'muted'
      const fix=stage>=4
      const merge=stage===3?'直接用 u':stage>=4?'取来路的值':'重算 a + b'
      let left=box(72,4,216,32,'a = 2，b = 3',stage===0?'hot':'')
        +arrow(132,36,88,60,on(true))+arrow(228,36,272,60,on(false))
        +text(52,48,'真',16,on(true))+text(308,48,'假',16,on(false))
        +box(8,64,160,28,'u = a + b',cond&&stage===1?'hot':'')
        +box(8,96,160,28,'y = u × u',cond&&stage===1?'hot':'')
        +box(192,64,160,28,'y = 0',!cond&&stage===1?'hot':'')
        +arrow(88,update?(fix?188:156):124,128,208,on(true))+arrow(272,fix?124:92,232,208,on(false))
        +box(72,212,216,40,merge,stage===2||stage===3||stage===5?'hot':'')
      if(update)left+=box(8,128,160,28,'a = a + 1',stage===1?'hot':'',16)
      if(fix){
        left+=box(192,96,160,28,'补算 a + b',cond?'':'hot',16)
        if(update)left+=box(8,160,160,28,'补算 a + b','hot',16)
      }
      let right=text(180,16,'所选路径　·　只数 a + b',18,'teal')
        +cells(12,40,336,36,['当前 a','可见 u','当前 y'],-1,17)
        +cells(12,80,336,36,stage===0?[a,'·','·']:[current,u??'未定义',y],stage===1?1:-1,17)
      const row=(k,name,value,count)=>
        text(12,152+k*40,name,16,'muted','start')+
        box(108,134+k*40,140,36,value===null?'缺定义':'z = '+value,value===answer?'ok':'hot',17)+
        text(304,152+k*40,count+' 次',17)
      if(stage>=2)right+=row(0,'原程序',answer,cost)
      if(stage>=3)right+=row(1,'直接替换',naive,Number(cond))
      if(stage>=5)right+=row(2,'按边修复',(reusable?u:need)+y,Number(cond)+Number(!reusable))
      steps.push(step(title,note,left,right))
    }
    record('先选定 c 的真假','只高亮本次实际走的路径。真路计算 u 和平方，假路把 y 设成零。',0)
    record(cond?'经过真路':'经过假路',cond?'先算出 u = 5，平方得到 y = 25。'+
      (update?'随后把 a 改成 3，u 留下的仍是旧和。':'两个加数都没改。'):'y = 0。这一路没有给 u 赋值，不能假设另一条路算过的结果就在手边。',1)
    record('记录原来的结果','汇合处重新计算 '+current+' + '+b+' = '+need+'，再加 y 得到 '+answer+'。这一路共算了 '+cost+' 次 a + b。',2)
    record('试着直接改成 u + y',u===null?'这一路根本没写过 u，无法给这个式子填数。':
      update?'写 a 之前的 u 仍为 5。直接替换得到 '+naive+'，比正确答案小 1。':'真路可以复用，但仅凭这条路还不能删掉公共加法。',3)
    record('只在缺结果的边上补算',reusable?'当前路径已经有可用的 u，沿这条边直接传给汇合处即可。':
      '在本路最后一次写入之后补算，得到当前的 '+current+' + '+b+' = '+need+'。另一条边独立检查。',4)
    record('从实际来路取值','用 φ 选取本路径交来的 '+need+'，再加 '+y+' 得到 '+answer+'。'+
      (reusable?'本路径省下一次加法。':'本路径没有减少加法次数，也没有错误地借用旧结果。'),5)
    return {label,steps}
  }
  window.lessonDemo({
    title:'补哪一条边才能删掉重复加法',
    intro:'只统计表达式 a + b 的计算次数。先对照真假两路，再在真路末尾改写 a，比较直接替换和按边修复。',
    cases:[run('真路',true,false),run('假路',false,false),run('真路改写 a',true,true)]
  })
})()
