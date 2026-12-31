(() => {
  const {step,box,cells,text}=window.demoArt
  function fill({label,rules,names,terms,follow,firstOf}){
    const steps=[],table=new Map()
    const fmt=values=>values.size?'{ '+[...values].join('  ')+' }':'∅'
    const conflicts=new Set()
    function draw(r,first,cols,title,note){
      let left=text(180,20,r?'本次准备写入的规则':'检查每一格',18,'teal')
      if(r){
        left+=box(20,48,320,44,r.no+'　'+r.label,'hot',20)+
          text(180,120,'FIRST(右部) = '+fmt(first),18)+text(180,160,'FOLLOW('+r.lhs+') = '+fmt(follow[r.lhs]),18)+
          box(12,200,336,40,first.has('ε')?'可空，补上后继列':'不可空，只查开头','ok')
      }else{
        left+=box(12,56,336,48,table.size+' 格有规则，'+conflicts.size+' 格冲突',conflicts.size?'hot':'ok')+
          text(180,148,conflicts.size?'冲突格 '+[...conflicts].join('、'):'每格至多一个编号',19)+
          text(180,204,'空格遇到相应输入就报错',17,'muted')
      }
      let right=text(180,16,'栈顶 ↓　　 向前看 →',17,'muted')+
        cells(0,40,360,32,['行',...terms],-1,16)
      names.forEach((n,i)=>{
        const row=terms.map(t=>table.get(n+','+t)?.join('/')||'·')
        const tones=terms.map(t=>conflicts.has(n+','+t)?'hot':r?.lhs===n&&cols.has(t)?'ok':'')
        right+=cells(0,76+i*36,360,32,[n,...row],[n===r?.lhs?'hot':'',...tones],16)
      })
      steps.push(step(title,note,left,right))
    }
    for(const r of rules){
      const first=firstOf(r.rhs),cols=new Set(first)
      if(cols.delete('ε'))for(const c of follow[r.lhs])cols.add(c)
      let collision=''
      for(const c of cols){
        const key=r.lhs+','+c,slot=table.get(key)||[]
        if(slot.length){conflicts.add(key);collision=key}
        table.set(key,[...slot,r.no])
      }
      draw(r,first,cols,'把规则 '+r.no+' 写进 '+r.lhs+' 行',collision?'在 ['+collision+'] 保留两个编号。只看一个输入无法决定选哪条，不能用新规则覆盖旧规则。':
        '写入 '+[...cols].join('、')+' 列。'+(first.has('ε')?'ε 不占输入列。右部能消失，就要允许外层接手。':'从右部的第一个可能出现的词就能确定这些列。'))
    }
    draw(null,null,null,conflicts.size?'发现 LL(1) 冲突':'填表完成',conflicts.size?'试着决定何时消去 A。眼前的 a 可能属于 A，也可能属于外层 S 的后缀。':'按栈顶符号找到行，再拿当前输入查列。这里的数字是规则编号。')
    return {label,steps}
  }
  window.lessonDemo({title:'从集合填出 LL(1) 预测表',intro:'先预测空规则应该填进哪几列，再点下一步。切到冲突文法，找出同一格里挤进两个编号的原因。',cases:window.predict.map(fill)})
})()
