(() => {
  'use strict'
  const {box,text,path,step}=window.demoArt
  function run(input){
    if(!/^[1-6]\s+[1-4]$/.test(input))throw Error('先写占用周期数 1 到 6，再写启动间隔 1 到 4。')
    const [d,ii]=input.split(/\s+/).map(Number)
    const copies=Math.ceil(d/ii), steps=[], total=copies+1, span=(total-1)*ii+d, unit=274/span
    for(let i=0;i<total;i++){
      const now=i*ii
      const live=Array.from({length:i+1},(_,k)=>k).filter(k=>k*ii+d>now)
      let left=text(180,15,'每段从发射开始，占 '+d+' 拍',17)
      const h=Math.min(41,189/total)
      for(let j=0;j<=i;j++){
        const y=36+j*h, active=live.includes(j)
        left+=text(27,y+11,'轮 '+j,15,active?'ink':'muted')
        left+=box(62+unit*j*ii,y,unit*d,22,'',j===i?'hot':active?'ok':'dim')
      }
      const x=62+now*unit
      left+=path('M'+x+' 31V224','accent',2,'4 3')+text(180,239,'竖线在周期 '+now,16)
      let right=text(180,15,'此时还占着位置的值',17)
      const list=Array.from({length:copies},(_,k)=>live.find(j=>j%copies===k))
      for(let j=0;j<copies;j++){
        const x=14+(j%3)*112,y=51+Math.floor(j/3)*58,k=list[j]
        right+=box(x,y,106,44,'X'+j+' '+(k===undefined?'空':'轮 '+k),k===i?'hot':k===undefined?'dim':'',16)
      }
      right+=text(180,180,'同时需要 '+live.length+' 只',17)+text(180,221,'轮号除以 '+copies+' 取余数选名字',16)
      const title=i===copies?'最少要 '+copies+' 只，X0 可以复用':'周期 '+now+'，第 '+i+' 轮用 X'+i
      const note=i===0?'只统计加载结果，采用半开区间。第 0 轮占用从 0 开始，到 '+d+' 之前结束，周期 '+d+' 已经可以复用。':
        i===copies?'每 '+ii+' 拍有一个新结果。前 '+copies+' 个区间同时相交过，而 '+now+' ≥ '+d+'，所以轮换这 '+copies+' 个名字足够。其他在途值的压力另算。':
        '此时 0 号结果仍占着 X0，因为 '+now+' 小于 '+d+'。不能在读者用完旧值之前就把同一名字分给新结果。'
      steps.push(step(title,note,left,right))
    }
    return {label:'占 '+d+'，隔 '+ii,steps}
  }
  window.lessonDemo({title:'给重叠的几轮加载轮换名字',intro:'只看同一条加载在不同轮的结果。改变一个值要占几拍、几拍开始下一轮，看看周期表排好后还要多少只寄存器。',
    cases:['4 2','5 2','2 2'].map(run),custom:{prompt:'填占用长度（1～6 拍）和启动间隔（1～4 拍），空格分隔。只研究这组值的占位。',initial:'6 1',run}})
})()
