(() => {
  'use strict'
  const {step,text,cells,box,arrow}=window.demoArt
  // A,B,C,D can vanish or produce the corresponding lowercase terminal.
  function derive(source){
    if(!/^[ABCDabcd]{1,8}$/.test(source))throw Error('请用 A、B、C、D 和 a、b、c、d 写 1 至 8 个符号，大小写有区别。')
    const letters=[...source],steps=[],first=new Set()
    let witness='',visited=0,nullable=true
    function draw(title,note,i=-1,done=false){
      const flags=letters.map((_,j)=>j===i?'hot':j<visited?'ok':'dim')
      const left=text(180,17,'求整段的 FIRST',18,'teal')+cells(6,47,348,40,letters,flags,19)+
        text(180,118,'大写字母可消失，小写字母必须读',16,'muted')+
        ['A','B','C','D'].map((v,k)=>box(14+169*(k%2),146+50*Math.floor(k/2),160,39,v+' → '+v.toLowerCase()+' 或 ε',letters[i]===v?'hot':'',17)).join('')
      const right=text(180,18,'让前面可空的符号都消失',16,'teal')+
        box(18,52,324,39,witness||'观察第一个符号',done?'ok':'',17)+arrow(180,91,180,132)+
        text(180,155,'目前可见的首符号',16,'muted')+
        box(18,184,324,45,first.size?'{ '+[...first].join('，')+' }':'∅',done?'ok':'hot',20)
      steps.push(step(title,note,left,right))
    }
    draw('先把规则摊开','按本节的记法，整段能推导出空串时才把 ε 加进 FIRST。这里的大写字母各能产生对应的小写字母，也能消失。')
    for(const [i,c] of letters.entries()){
      const terminal=c.toLowerCase(),repeated=first.has(terminal)
      first.add(terminal)
      visited=i+1
      nullable=c!==terminal
      witness=source+' ⇒* '+terminal+source.slice(i+1)
      draw('第 '+(i+1)+' 位可以让 '+terminal+' 打头',(repeated?'集合里已经有它，不用再添。':'把 '+terminal+' 加入集合。')+
        (nullable?'若当前位置改选 ε，后面的符号还有机会成为第一个。':'这里的 '+c+' 是实际终结符，不能跳过。其余位置不会再给整段增加首符号。'),i)
      if(!nullable)break
    }
    if(nullable){
      first.add('ε')
      witness=source+' ⇒* ε'
    }
    draw('FIRST = { '+[...first].join(', ')+' }',nullable?'每一位都能消失，因此整段也能为空，最后补入 ε。':
      '前面 '+(visited-1)+' 位可空，第 '+visited+' 位不可空。共检查 '+visited+' 个位置，整段不能推出 ε。',-1,true)
    return {label:source,steps}
  }
  window.lessonDemo({title:'可空前缀能让谁走到最前面',intro:'把 ABC 和 ABcD 分别当作一条产生式的右部。沿着可空的前缀向右走，观察什么时候可以停，什么时候应当加上 ε。',
    cases:['ABcD','ABC','ABAbD','dABC'].map(derive),custom:{prompt:'输入 1 至 8 个 A 至 D 或 a 至 d。大写字母可空，小写字母是终结符。',initial:'AABdC',run:derive}})
})()
