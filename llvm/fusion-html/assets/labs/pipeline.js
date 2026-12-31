window.paperLab('pipeline',[
  ['启动间隔',[['2','2 周期'],['1','1 周期'],['3','3 周期']]],
  ['累加的延迟',[['2','2 周期'],['3','3 周期']]]
],({strip,row,cells,quiz,end},interval,latency)=>{
  const ii=Number(interval),wait=Number(latency)
  const board=strip('读 L 等 3，取正 M 等 1','累加 A 等 '+wait)+
    cells([['轮次','发射'],['L','读'],['M','取正'],['A','累加'],
      ...[0,1,2].flatMap(i=>[i,i*ii,i*ii+3,i*ii+4])],-1,4)
  quiz(board,'第 0 轮的累加结果到哪一刻可用？',4+wait,[4,5,6,7],
    '从发射时刻 4 开始，再等 '+wait+' 个周期。','表里全是发射时刻，尚未算上出结果的时间。')
  const next=board+row('A₀ 可用时刻',4+wait)+row('M 和 A 共用一个端口','每周期只收一条')
  const issues=[]
  if(4+wait>4+ii)issues.push('late')
  if(3+ii===4)issues.push('port')
  quiz(next,'照表启动前三轮，会违反哪些约束？',issues,[['late','A₁ 等不到部分和'],['port','M₁ 和 A₀ 同时占端口']],
    '依赖检查可用时刻，端口检查发射时刻。两项分别核对。','相等时可以读到刚交出的和。相等时两条算术指令却不能共享发射端口。')
  const bound=Math.max(2,wait)
  quiz(next,'保持轮内时差，最小可行的整数间隔是多少？',bound,[1,2,3,4],
    '每轮要发两条算术指令，下一次累加还要等 '+wait+' 个周期。','同时满足两个下界，再把候选填回表里检查。')
  end(next,'这张表'+(issues.length?'不可行':'可行')+'，最小可行间隔为 '+bound+'。',
    '取这个间隔，M 和 A 的发射余数相差 1，互不重复。读使用另一端口。这里没有限制寄存器数量。')
})
