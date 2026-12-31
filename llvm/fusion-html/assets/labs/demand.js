window.paperLab('demand',[
  ['求值策略',[['need','按需，共用单元'],['name','按名'],['value','按值']]],
  ['函数体',[['2','x + x'],['3','x + x + x'],['0','常量 7，不用 x']]]
],({strip,row,cells,quiz,end},mode,times)=>{
  let runs=0,sum=0
  const count=Number(times)
  const board=()=>strip('纯函数 expensive() 返回 8')+cells([['计算次数',runs],['已加的和',sum]])+
    row('交给函数的实参',mode==='name'?'一段表达式':!runs?'还未求出':'已保存 8')
  for(let i=0;i<=count;i++){
    const act=!i?(mode==='value'?'eval':'wait'):mode==='name'||!runs?'eval':'use'
    quiz(board(),i?'第 '+i+' 次需要 x，该做什么？':'刚要进入函数体，先做什么？',act,
      [['eval','计算表达式'],['wait','暂缓计算'],['use','取已有的值']],
      !i?'按值在进入前算好，另外两种等到第一次使用。':'按名重新算。按需在第一次计算后记下结果。',
      '只有按值和按需会保留算出的 8，按名保留的是求值方法。')
    if(act==='eval')runs++
    if(i)sum+=8
  }
  end(board(),'共计算 '+runs+' 次，返回 '+(count?sum:7)+'。','改成根本不会读取 x 的函数，能把按值和按需分开。再让 x 被读两次，能把按名和按需分开。')
})
