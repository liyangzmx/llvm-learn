(() => {
  'use strict'
  const {step,text,box,cells,arrow,path}=window.demoArt
  function run(a,b){
    const slots=Array.from({length:8},(_,t)=>t)
    const fixed=[slots.map(t=>t<a?'A':'·'),slots.map(t=>t>=b?'B':'·'),slots.map(()=>'·')]
    const grid=fixed.map(row=>row.slice())
    const steps=[]
    const peak=Math.max(...slots.map(t=>1+Number(t<a)+Number(t>=b)))
    const moves=Array.from({length:9},(_,k)=>k).filter(k=>k>=a&&k<=b)
    const first=moves[0]??b
    const rowNames=['R0','R1','S']
    const cx=t=>65+38*t
    function record(title,note,rule,action,focus=-1,boundary=-1,transfer=null){
      const placed=slots.filter(t=>grid.some(r=>r[t]==='x')).length
      let left=text(180,14,'A 用 R0 到 '+a+' 前　·　B 从 '+b+' 起用 R1',16)
      for(const t of slots)left+=text(cx(t),45,t,16,'muted')
      grid.forEach((row,i)=>{
        const tone=row.map(v=>v==='x'?'ok':v==='·'?'dim':i===focus?'hot':'')
        left+=text(22,87+51*i,rowNames[i],17)+cells(48,67+51*i,300,40,row,tone,17)
      })
      if(boundary>=0){
        const x=cx(boundary)-19
        left+=path('M'+x+' 56v161','accent',2,'5 3')
      }
      left+=text(180,235,'· 空位　x 输入的 37　S 栈槽',16,'muted')
      let right=text(180,15,'含 x 的峰值为 '+peak+'　·　已安排 '+placed+' / 8 格',17)
        +box(10,42,340,43,rule,'hot',17)
      if(transfer){
        right+=box(32,110,100,46,transfer[0]+'　37','',17)+arrow(133,133,226,133,'accent')
          +box(228,110,100,46,transfer[1]+'　37','ok',17)
          +text(180,180,'边界 '+boundary+'　先读旧位置再交接',16,'muted')
      }else{
        right+=text(180,112,'边界 k　前一格读完，下一格还没写',16,'muted')
          +cells(5,136,350,40,[0,...slots.map(t=>t+1)],Array.from({length:9},(_,k)=>moves.includes(k)?k===boundary?'hot':'ok':'dim'),16)
      }
      right+=text(180,222,action,17)
      steps.push(step(title,note,left,right))
    }
    const put=(r,start,end)=>{
      for(let t=start;t<end;t++){
        if(grid.some(row=>row[t]==='x')||grid[r][t]!=='·')throw Error('一个时段有重复指派')
        grid[r][t]='x'
      }
    }
    record('37 要从第 0 格活到第 7 格','开头读一次，最后还要用一次。A、B 位置固定，先不准用栈。试着挑一行，从头向右读。','x 在八格都要有去处','实框可换位，虚框不可换位')
    record('试 R0，从第 0 格就遇到 A','A 读完之前不能写入 R0。第一格只能让 x 坐 R1。','R0 要等到边界 '+a,'换入 R0 要求 k ≥ '+a,0,a)
    record('试 R1，第 '+b+' 格开始遇到 B','B 首次写入之后，R1 再也读不回 37。两行都不能固定占满八格。','R1 最迟在边界 '+b+' 交出','离开 R1 要求 k ≤ '+b,1,b)
    record(moves.length?'找到 '+moves.length+' 个换位边界':'没有直接换位的边界',
      moves.length?'两个要求同时满足，选最早的边界 '+first+'。这里假设相邻两格之间可以插入搬运。':'第 '+b+' 格到第 '+(a-1)+' 格两只都被占着。没有第三只寄存器，也不能重新算出输入。',
      a+' ≤ k ≤ '+b,moves.length?'可选 k = '+moves.join('、'):'需要额外保存 '+(a-b)+' 格')
    put(1,0,first)
    record('先在 R1 保存 '+first+' 格','读到竖线就停。前一格已经读完，下一格尚未写入。猜一猜，现在能写 R0 吗？','x 在 R1 的区间 [0, '+first+')','停在边界 '+first,-1,first)
    if(moves.length){
      put(0,first,8)
      record('把 37 从 R1 交给 R0','A 已经读完，B 还未覆盖 R1。运行时只搬一次，随后一直用 R0。','R0 ← R1','寄存器间复制一次',-1,first,['R1','R0'])
    }else{
      put(2,b,a)
      record('B 写入前，先存 37','栈槽 S 留住 x。两只寄存器都在用的这段时间，x 没有新的读者。','S ← R1','栈槽保留区间 ['+b+', '+a+')',-1,b,['R1','S'])
      put(0,a,8)
      record('A 读完后，把 37 装入 R0','栈槽现在可以让给别人。最后一次使用从 R0 读，存取次数与中间有几格无关。','R0 ← S','R0 保留到最后一格',-1,a,['S','R0'])
    }
    record(moves.length?'1 次复制，0 次访存':'0 次寄存器间复制，2 次访存',
      '第 7 格从 R0 读到 37。'+(moves.length?'首尾强制使用不同位置，至少要换一次。':'输入没有其他副本，挤满时先存，最后一次读之前还要取回。'),
      'R0 最终交出 37',moves.length?'只要一次交接':'一存一取，共用一个栈槽')
    return {label:'a = '+a+'，b = '+b,steps}
  }
  window.lessonDemo({
    title:'整段放不下，在哪里换寄存器',intro:'让输入 37 活过八格。移动两段固定占用的边界，试出什么时候一次复制就够，什么时候要借栈槽。',
    cases:[run(2,5),run(4,4),run(6,3)],
    custom:{prompt:'输入 A 的结束边界 a 和 B 的开始边界 b，均为 1 到 7，用空格分开',initial:'3 6',run:value=>{
      const m=value.trim().match(/^([1-7])\s+([1-7])$/)
      if(!m)throw Error('请用空格隔开两个 1 到 7 的整数。')
      return run(+m[1],+m[2])
    }}
  })
})()
