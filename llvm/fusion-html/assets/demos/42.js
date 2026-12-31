(() => {
  'use strict'
  const {step,text,box,cells}=window.demoArt
  const bits=x=>x.toString(2).padStart(9,'0').split('')
  function run(label,x,y,k){
    const steps=[],sum=x+y,byte=sum&255,source=byte>>>k,wide=sum>>>k
    const wrong=wide&255,mask=255>>>k,fixed=wide&mask
    const row=(title,value,top,hot,keep)=>{
      let body=text(8,top,title,17,'ink','start',620)
      if(value==null)return body+box(8,top+14,344,36,'待计算','dim',16)
      const tones=bits(value).map((_,i)=>i===hot?'hot':i<keep?'dim':'')
      body+=text(348,top,value,20,'teal','end',680)
      return body+cells(6,top+14,348,36,bits(value),tones,18)
    }
    function record(n,title,note){
      const reference=n>=2
      let left=text(8,16,'按字节语义执行',18,'teal','start',700)+text(352,16,x+' + '+y,18,'ink','end')
      left+=row('宽和 · 顶格权值 256',sum,52,0,0)
      left+=row('取低八位',n>=1?byte:null,124,0,1)
      left+=row('逻辑右移 '+k+' 位',reference?source:null,196,k,k+1)
      let right=text(8,16,'尝试先做宽移位',18,'teal','start',700)+text(352,16,'位号 8 → '+(8-k),17,'muted','end')
      right+=row('宽和直接右移 '+k+' 位',n>=3?wide:null,52,k,0)
      right+=row('只保留低八位',n>=4?wrong:null,124,k,1)
      if(n<5)right+=row('再试一个更短的掩码',null,196)
      else right+=row('按位与 '+mask+'，留 '+(8-k)+' 位',fixed,196,k,k+1)
      steps.push(step(title,note,left,right))
    }
    record(0,'把进位放在第九格','位号从右边的 0 数到左边的 8。'+x+' 加 '+y+' 得 '+sum+'，第 8 位是 '+(sum>>>8)+'。继续跟着这一位走。')
    record(1,'在字节边界截断','先把加法结果转为无符号字节，只剩 '+byte+'。图中虚线格标出不用的高位，填零方便对照。')
    record(2,'按题意得到 '+source,'右移 '+k+' 位就是把 '+byte+' 除以 '+(1<<k)+' 后取整数部分。左边空出的高位全部补零。')
    record(3,'换一条路，先移动宽和','让刚才的第 8 位也跟着右移。它现在在第 '+(8-k)+' 位，已经进入最低八格，权值变为 '+(256>>>k)+'。')
    record(4,wrong===source?'这组数恰好相同':'多出的 '+(wrong-source)+' 从哪来',wrong===source?'因为宽和没进位，带入字节的是零。这组输入不能证明两个次序等价。':'宽移得到 '+wide+'，截到八位仍是 '+wrong+'，比预期的 '+source+' 多出一份移入字节的进位。')
    record(5,'修正后两条路都得 '+fixed,'原字节有 8 位，右移后只剩 '+(8-k)+' 个有效位。把 '+wide+' 与 '+mask+' 按位相与，保留的恰是原位号 '+k+' 到 7。')
    if(fixed!==source||wrong-source!==(sum>>>8)*(256>>>k))throw Error('logical shift')
    return {label,steps}
  }
  window.lessonDemo({title:'追踪越过字节边界的进位',intro:'看同一份无符号和先截断再右移，或先右移再截断。橙框跟踪原来的第 8 位。换一个移位距离，找出该留下的位数。',
    cases:[run('250 + 13',250,13,1),run('255 + 1',255,1,1),run('不进位',242,13,1),run('右移 3 位',250,13,3)],
    custom:{prompt:'用空格分隔两个无符号字节（0～255）和右移位数（1～7）。',initial:'250 13 2',run:s=>{
      const m=s.match(/^(\d{1,3})\s+(\d{1,3})\s+([1-7])$/)
      if(!m||+m[1]>255||+m[2]>255)throw Error('例如 255 1 2 表示相加后右移两位。每个加数不能超过 255。')
      return run(s,+m[1],+m[2],+m[3])
    }}})
})()
