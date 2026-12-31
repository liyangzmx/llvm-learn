(() => {
  'use strict'
  const {box,text,path,step}=window.demoArt
  function run(input){
    if(!/^\d{1,4}$/.test(input))throw Error('请输入 0 到 9999 的运行次数。')
    const n=Number(input), steps=[]
    const totalTime=(a,b)=>a+b*n
    const quick=totalTime(2000,120), deep=totalTime(20000,90), diff=deep-quick
    const top=Math.max(quick,deep), scale=305/top
    const verdict=diff===0?'两种方案打平':(diff>0?'快速构建':'深入优化')+'省 '+Math.abs(diff)+' 毫秒'
    for(let i=0;i<4;i++){
      let left=text(180,20,'构建一次，再运行 '+n+' 次',19)
      for(const [j,name,start,cost] of [[0,'快速',2000,120],[1,'深入',20000,90]]){
        const y=70+84*j
        left+=text(20,y-20,name+'　'+start+(i?' + '+cost+' × '+n+' = '+totalTime(start,cost):'')+' 毫秒',16,'ink','start')
        left+=path('M22 '+(y+12)+'h'+scale*start,'muted',19)
        if(i&&n)left+=path('M'+(22+scale*start)+' '+(y+12)+'h'+scale*n*cost,'accent',19)
      }
      left+=text(180,221,'左段付构建时间，右段付运行时间',16)
      let right=text(180,21,'深入优化多花的时间',18)
      right+=box(39,46,282,43,'构建多花 18000 毫秒',i===0?'hot':'')
      if(i)right+=box(39,106,282,43,'运行省下 '+(n*30)+' 毫秒',i===1?'hot':'')
      if(i>1)right+=box(17,170,326,47,i===2?'差额 = '+diff+' 毫秒':verdict,'hot',17)
      const [t,note]=[
        ['先付一次构建费','把秒换成毫秒再相减。构建费用只付一次，灰色的两段从同一个起点量。'],
        ['按次数加上运行费','每跑一次多省 120 − 90 = 30 毫秒。这批运行共节约 '+n*30+' 毫秒。'],
        ['把节省从多花的时间里扣掉','18000 − 30 × '+n+' = '+diff+'。结果为正说明深入优化还没把多花的时间赚回来。'],
        [verdict,'600 次恰好抵消额外开销，601 次才开始节省。这道题假定每次运行都复用同一份程序，未计算并行和等待。']
      ][i]
      steps.push(step(t,note,left,right))
    }
    return {label:n+' 次',steps}
  }
  window.lessonDemo({title:'多编译 18 秒，跑几次能省回来？',intro:'两份程序做同一件事。拖到打平的那一刻，再把运行次数改动一次。图中时间沿用正文的假想数据。',
    cases:['10','600','601'].map(run),custom:{prompt:'程序只构建一次。输入运行次数，范围为 0 到 9999。',initial:'599',run}})
})()
