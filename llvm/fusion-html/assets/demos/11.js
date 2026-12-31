(() => {
  const {step,text,box}=window.demoArt
  const fmt=s=>s.size?'{ '+[...s].join('  ')+' }':'∅'
  function run({label,rules,names,history}){
    const steps=[]
    let last='',round=0
    for(const {kind,next,changes} of history){
      const first=kind==='FIRST'
      if(last!==kind){round=0;last=kind}
      round++
      const left=text(180,16,'本轮用到的规则加粗标出',17,'muted')+rules.map(({label,no},i)=>
        box(28,36+i*27,304,24,no+'　'+label,changes.some(c=>c.rule.no===no)?'ok':'',16)).join('')
      const right=text(180,16,kind+' · 第 '+round+' 轮结束',18,'teal')+names.map((n,i)=>{
        const add=changes.filter(c=>c.n===n).flatMap(c=>c.added)
        return box(4,44+i*36,48,32,n)+
          box(56,44+i*36,192,32,fmt(next[n]),add.length?'ok':'',16)+
          box(252,44+i*36,104,32,add.length?'+'+add.join(' '):'—',add.length?'hot':'dim',16)
      }).join('')+text(180,240,round===1&&!first?'起始符的 FOLLOW 已放入 $':'右列只记本轮新添的成员',16,'muted')
      const c=changes[0]
      const note=c?('以规则 '+c.rule.no+' 为例。'+c.why+' 给 '+kind+'('+c.n+') 添入 '+c.added.join('、')+'。'+(round===1&&!first?'起始符可以直接跟结束标记 $。':'每轮只读上轮的结果。')):
        first?'整轮没有新增成员，FIRST 已经稳定。保留它，再开始算 FOLLOW。':'已经完整检查所有规则。没有新增成员，FOLLOW 也稳定了。后继里不应出现 ε。'
      steps.push(step(kind+' 第 '+round+' 轮'+(c?'，传递新符号':'，集合不再增加'),note,left,right))
    }
    return {label,steps}
  }
  window.lessonDemo({title:'FIRST 和 FOLLOW 逐轮传播',intro:'每轮只用上一轮的集合。把文法切到连续可空，观察为什么看过 A 以后，仍要继续看 B 和 c。',cases:window.predict.map(run)})
})()
