(() => {
  'use strict'
  const {step,text,box,path}=window.demoArt
  const input=[3,-2,0,5]
  function run(label,ii,aTime,delay){
    const steps=[]
    // One load port and one arithmetic port. Start and ready times name clock edges.
    const rounds=input.map((x,r)=>({r,L:r*ii,M:r*ii+3,A:r*ii+aTime,end:r*ii+aTime+delay}))
    const finish=rounds.at(-1).end
    const event=(r,op)=>op+r.r
    const who=(items,op)=>items.map(r=>event(r,op)).join('、')
    let sum=0
    for(let t=0;t<=finish;t++){
      const at=op=>rounds.filter(r=>r[op]===t)
      const loads=at('L'),maxes=at('M'),adds=at('A'),ready=at('end')
      const collide=maxes.length+adds.length>1
      const early=adds.find(r=>r.r>0&&rounds[r.r-1].end>t)
      const block=collide||!!early
      const activity=[]
      for(const {r} of ready){
        sum+=Math.max(input[r],0)
        activity.push('A'+r+' 的结果到达，部分和更新为 '+sum+'。')
      }
      for(const {r} of loads)activity.push('L'+r+' 发出，读数 '+input[r]+' 在周期 '+(t+3)+' 可用。')
      if(collide)activity.push(who(maxes,'M')+' 和 '+who(adds,'A')+' 同时申请唯一的算术端口，不能照表发射。')
      else if(early)activity.push('A'+early.r+' 要用上一轮的和，但要到周期 '+rounds[early.r-1].end+' 才拿得到。算术端口空闲也不能发射。')
      else{
        for(const {r} of maxes)activity.push('M'+r+' 取 '+input[r]+' 与 0 的较大者，下一拍可用。')
        for(const {r,end} of adds)activity.push('A'+r+' 发出，计算 '+sum+' + '+Math.max(input[r],0)+'，要等到周期 '+end+'。')
      }
      if(!activity.length)activity.push('这一拍没有新操作发射，也没有新的和到达。已经送进流水线的工作仍在推进。')
      const pitch=312/(finish+1)
      let grid=text(8,16,'轮次',16,'muted','start')+text(348,16,'发射时间　→',16,'teal','end')
      const x=k=>40+pitch*(k+.5)
      grid+=box(40+t*pitch,62,pitch,138,'','hot')
      for(let k=0;k<=finish;k++){
        if(!(k%2))grid+=text(x(k),48,k,14,k===t?'accent':'muted')
      }
      for(const r of rounds){
        const y=80+r.r*34
        grid+=text(16,y,r.r,17,'ink')
        grid+=path('M40 '+(y+16)+' H352','rule',1)
        for(const [op,glyph] of [['L','L'],['M','M'],['A','A'],['end','✓']]){
          const time=r[op]
          grid+=text(x(time),y,glyph,16,time===t?'accent':time<t?'teal':'muted','middle',time===t?800:520)
        }
      }
      grid+=text(180,228,'L 读　M 取正　A 加　✓ 和可用',16,'muted')
      const heading='II = '+ii+'　首个 A 在 '+aTime+'　加法延迟 '+delay
      let ports=text(180,16,heading,17,'teal','middle',680)
      const units=[['加载端口',who(loads,'L')],['算术端口',[who(maxes,'M'),who(adds,'A')].filter(Boolean).join('、')],['可用的和',sum]]
      units.forEach(([key,value],j)=>{
        const y=38+j*44
        ports+=text(12,y+18,key,17,'ink','start')+box(120,y,228,36,value===''?'空闲':value,block&&j===1?'hot':value!==''?'ok':'dim',18)
      })
      const status=collide?'冲突 · 两条算术操作':early?'停下 · 上一轮的和未到':t===finish?'四轮完成　总和 '+sum:'周期 '+t+'　已完成 '+rounds.filter(r=>r.end<=t).length+' / 4 轮'
      ports+=box(12,190,336,54,status,block?'hot':'ok',18)
      const title=collide?'算术端口冲突':early?'部分和还没到':t===finish?'完成四轮，得到 '+sum:'观察发射和结果'
      steps.push(step('周期 '+t+' · '+title,activity.join(''),grid,ports))
      if(block)break
    }
    return {label,steps}
  }
  window.lessonDemo({title:'让四轮循环在同一条时间轴上重叠',intro:'一条加载通道，一条算术通道。橙框每步走一拍，II 是相邻两轮的启动间隔。把第一次加法推迟一拍，再看第 5 拍谁会争用端口。',
    cases:[run('每两拍启动',2,4,2),run('推迟加法',2,5,2),run('慢加法',2,4,3),run('间隔也增大',3,4,3)],
    custom:{prompt:'用空格分隔启动间隔（1～3）、首次加法时刻（4 或 5）、加法延迟（2 或 3）。',initial:'1 4 2',run:s=>{
      const m=s.match(/^([1-3])\s+([45])\s+([23])$/)
      if(!m)throw Error('检查三个数字的范围，例如 3 5 2。')
      return run(s,+m[1],+m[2],+m[3])
    }}})
})()
