window.paperLab('narrow',[
  ['两个字节',[['wrap','250 + 13'],['edge','250 + 16'],['plain','4 + 5'],['zero','255 + 1']]]
],({strip,row,cells,quiz,end},mode)=>{
  const [x,y]={wrap:[250,13],edge:[250,16],plain:[4,5],zero:[255,1]}[mode]
  const sum=x+y,lo=sum&255,high=sum>>>8
  const board=strip('先截成 8 位，再判断是否 < 10')+row('32 位加法',x+' + '+y+' = '+sum)
  const bits=sum.toString(2).padStart(9,'0')
  quiz(board+cells([['第 9 位',bits[0]],['第 8～5 位',bits.slice(1,5)],['第 4～1 位',bits.slice(5)]]),
    '按题意送入比较器的数是多少？',lo,[...new Set([sum,lo,0,10,255])],
    '低八位是 '+bits.slice(1)+'。每一个越过边界的进位都代表 256。','从 '+sum+' 里扣掉 '+high+' 份 256。')
  const test=board+cells([['宽和',sum],['低八位',lo]])
  quiz(test,'哪些数通过严格小于 10 的测试？',['wide','low'].filter(k=>(k==='low'?lo:sum)<10),
    [['wide','宽和'],['low','低八位']],'10 本身不能通过测试。','分开比较。两项都不满足时，留空再核对。')
  end(test+row('按规定返回',lo<10?'真':'假'),
    (sum<10)===(lo<10)?'这次判断相同。':'省略截断会翻转判断。',
    sum===lo?'这次没有进位。试一次 250 + 13。':lo===10?'虽然两个数都没通过测试，10 和 266 仍然是不同的数。':'与 255 做按位与会留下低八位。把这一步挪到比较之后已经太迟。')
})
