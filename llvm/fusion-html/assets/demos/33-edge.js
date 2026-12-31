(() => {
  'use strict'
  const {step,text,box,arrow,path,cells}=window.demoArt
  function run(limit){
    const steps=[]
    let current=0, early=0, incoming=0, i=0, next, saved
    function record(title,note,phase,condition){
      const again=phase==='back',exit=phase==='exit'
      const left=text(180,14,'上限 '+limit+'　·　第 '+(current+1)+' 轮',17)
        +box(76,38,208,38,'本轮 i = '+current,phase==='start'?'hot':'')
        +arrow(180,76,180,93)
        +box(76,96,208,39,next==null?'试算 i + 1':next+' < '+limit+' ？',phase==='test'?'hot':'')
        +arrow(128,135,128,176,again?'accent':'muted')
        +arrow(244,135,244,176,exit?'accent':'muted')
        +text(109,155,'是',16)+text(263,155,'否',16)
        +box(51,179,125,40,'Q　交给下轮',again?'hot':'',16)
        +box(198,179,126,40,'返回旧 i',exit?'hot':'',16)
        +path('M51 199H24V57',again?'accent':'muted',2,again?'':'5 4')
        +arrow(24,57,75,57,again?'accent':'muted')
        +text(180,239,'拆边方案　'+(condition||'先读本轮的值'),16,'muted')
      const row=(y,where,vals,emphasis)=>text(6,y+19,where,16,'ink','start')+
        cells(106,y,245,38,vals,emphasis,17)
      const right=text(180,14,'哪一个位置留给出口？',17)
        +row(34,'方案',['出口读','回边带'],['dim','dim'])
        +row(81,'提前覆盖',[early,early],exit?['hot','dim']:again?1:phase==='test'?0:-1)
        +row(128,'拆出 Q',[current,next??'·'],exit?['ok','dim']:again?1:-1)
        +row(175,'分开存',[saved??'·',phase==='start'?'·':incoming],exit?['ok','dim']:again?1:phase==='test'?['ok','ok']:-1)
        +text(180,233,exit?'只核对左列，右列作废':again?'只读右列，转入下一轮':'点号表示还未准备好',16,'muted')
      steps.push(step(title,note,left,right))
    }
    for(;;){
      i=incoming
      record('从'+(current?'回边':'入口')+'取到 '+current,'在拆边方案中，左图的 Q 只在回边上。右图另列提前写回和分开保存两种方案。先猜这轮会不会经过 Q。','start')
      next=current+1
      early=early+1
      incoming=i+1
      saved=i
      record('算出 next = '+next+'，先别跳转','提前覆盖把原来装 '+current+' 的位置改成了 '+early+'。拆边方案保留原位置，分开存的方案把两条路要读的值分别备好。','test','等条件决定去向')
      if(next>=limit){
        record('返回 '+current+'，提前覆盖误得 '+early,'比较为假，这一轮绕开回边上的 Q。即使三种方案都选对了出口，提前覆盖仍会多算 1。','exit','比较为假，绕开 Q')
        break
      }
      record('经过 Q，把 '+next+' 交给下轮','比较为真，可以放弃本轮的旧数了。三种方案给下一轮的数相同，这条路检验不出提前覆盖的错误。','back','比较为真，执行复制')
      current=next
      saved=next=undefined
    }
    return {label:'上限 '+limit,steps}
  }
  window.lessonDemo({
    title:'回边上的复制能提前吗',intro:'对照同一条循环的三种方案，先猜哪一轮会走到 Q，再看出口拿到的数。',
    cases:[run(3),run(0),run(5)],
    custom:{prompt:'输入一个 −9 到 9 的整数作为上限',initial:'4',run:value=>{
      const s=value.trim().replace('−','-')
      if(!/^-?[0-9]$/.test(s))throw Error('请输入 −9 到 9 的整数。')
      return run(Number(s))
    }}
  })
})()
