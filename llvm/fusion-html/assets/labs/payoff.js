window.paperLab('payoff',[
  ['运行次数',[['600','600 次'],['601','601 次'],['900','900 次']]],
  ['编译次数',[['1','只编译一次'],['2','换版，重编一次']]]
],({strip,cells,row,quiz,end},runs,versions)=>{
  const n=Number(runs),m=Number(versions)
  const board=strip('每个方案总共运行 '+n+' 次')+
    row('快速构建','编译 2 秒，每次运行 120 毫秒')+row('深入优化','编译 20 秒，每次运行 90 毫秒')
  quiz(board,'所有编译合起来，深入优化多花几秒？',18*m,[18,20,36,40],
    '每编译一次，差 18 秒。','两种方案都编译 '+m+' 次。')
  const work=board+row('编译差额',18000*m+' 毫秒')
  quiz(work,'只看运行部分，总共省多少毫秒？',30*n,[18000,18030,27000,36000],
    '每次节省 30 毫秒，共运行 '+n+' 次。','运行次数已是各次构建的合计，不要再乘版本数。')
  const fast=2000*m+120*n,slow=20000*m+90*n
  const choices=[['fast','快速构建'],['same','打平'],['slow','深入优化']]
  const win=choices[1+Math.sign(fast-slow)]
  quiz(work+row('运行节省',30*n+' 毫秒'),'算上编译，哪边总用时更少？',win[0],choices,
    '单位统一后再比较。','比较运行节省和编译差额。')
  end(cells([['快速，毫秒',fast],['深入，毫秒',slow]]),win[1]+'，总用时相差 '+Math.abs(fast-slow)+' 毫秒。',
    '在固定编译次数下，多花的时间到第 '+600*m+' 次运行才刚好抵完。')
})
