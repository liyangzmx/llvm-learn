// The actual instruction order in the scalar AArch64 exercise in the guide.
// x0, w1 and x2 remain inputs until the loop has finished.
window.paperLab('trace-count',[
  ['从哪里开始',[['second','第二轮，跟住 −2'],['all','从入口跑四轮'],['zero','只给一个 0'],['empty','空数组']]]
],({strip,row,cells,quiz,end},mode)=>{
  const a=mode==='empty'?[]:mode==='zero'?[0]:[3,-2,0,5]
  let i=mode==='second'?1:0,s=i?3:0,c=0,v='—',m='—'
  const board=(instruction,hot=-1)=>strip('x0 = 4096','w1 = '+a.length,'x2 = 4076')+
    (a.length?cells(a.map((x,k)=>[4096+4*k,x])):row('数组','没有可读项'))+
    cells([['x10 下标',i],['w8 和',s],['w9 项数',c],['w11 读数',v],['w12 增量',m]],hot,3)+
    row('执行',instruction,true)
  const alternatives=(...ns)=>[...new Set(ns)].sort((a,b)=>a-b)
  for(;;){
    const go=i<a.length
    quiz(board('cmp w10, w1',0),'接下来还能读一项吗？',go?'read':'exit',
      [['read','进入循环体'],['exit','去出口']],
      '下标 '+i+(go?' 仍小于 ':' 已达到 ')+'长度 '+a.length+'。','只有下标严格小于长度才去读。')
    if(!go)break
    const address=4096+4*i
    quiz(board('ldr w11, [x0, x10, lsl #2]',3),'本次从哪个地址读？',address,[4096,4100,4104,4108],
      '地址为 4096 加上 '+i+' × 4，读到 '+a[i]+'。','把 x10 左移两位，得到字节偏移。')
    v=a[i]
    quiz(board('add x10, x10, #1',0),'下标加一，w11 随之改变吗？','keep',
      [['keep','仍是 '+v],['later','自动读下一个元素']],
      '这里写的是 x10，之前读到的 w11 仍在。','只有重新读内存才能换成下一个元素。')
    ++i
    const inc=Math.max(0,v)
    quiz(board('bic w12, w11, w11, asr #31',4),'写进 w12 的数是多少？',inc,alternatives(-2,0,3,5),
      '按符号位铺开掩码。'+(v<0?'全 1 清掉所有位。':'全 0 留下原数。'),
      '这一步保留正数，负数变成零。')
    m=inc
    const count=c+Number(v<1)
    quiz(board('cmp w11, #1　→　cinc w9, w9, lt',2),'执行这两条指令后，w9 是几？',count,[c,c+1],
      v<1?'读数小于 1，跳过的项数增加一。':'读数为正，跳过的项数不变。','条件比较看的是 w11，零也算跳过。')
    c=count
    quiz(board('add w8, w8, w12',1),'这一轮结束时，w8 是几？',s+m,alternatives(s,s+m,s+1,s-2),
      '旧和 '+s+' 加上本轮增量 '+m+'。','看 w12 里的贡献，别把计数 w9 加进去。')
    s+=m
  }
  quiz(board('mov w0, w8　→　str w9, [x2]'),'地址 4076 最终写入几？',c,alternatives(0,1,2,a.length,s),
    'x2 指向计数位置，w0 用来返回和。','str 的第一个操作数是 w9。')
  end(cells([['返回 w0',s],['写入 4076',c],['读过的总项数',i]]),
    '和为 '+s+'，跳过 '+c+' 项。','数组已经用完，覆盖 w0 时不再需要 x0 中的基址。')
})
