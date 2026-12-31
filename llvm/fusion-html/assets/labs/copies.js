window.paperLab('copies',[
  ['同时复制',[['swap','两只寄存器互换'],['cycle','三只寄存器轮转']]],
  ['先保存',[['0','旧 r1'],['1','旧 r2']]]
],({strip,cells,row,ask,end},mode,start)=>{
  const n=mode==='swap'?2:3
  const regs=[3,8,5].slice(0,n),original=regs.slice()
  const temp=+start
  const ids=regs.map((_,i)=>'r'+(i+1))
  let t='？'
  const goal=ids.map((r,i)=>r+' ← '+ids[(i+1)%n])
  const board=()=>strip(...goal)+cells([...ids.map((r,i)=>[r,regs[i]]),['暂存',t]])+row('目标内容',original.slice(1).concat(original[0]).join('、'))
  ask(board(),'先保住 '+ids[temp]+' 的旧值。应做哪一步？','save',
    [['save','暂存 ← '+ids[temp]],...goal.map((s,i)=>[i,s,'直接覆盖 '+ids[i]+' 会丢掉旧的 '+regs[i]+'。'])],
    '所有右边都读取开始时的内容。依次执行时只有一个临时位置。','先保存指定的旧值，才能打开这条复制环。')
  t=regs[temp]
  for(let k=0;k<n;k++){
    const dst=(temp+k)%n,src=(dst+1)%n
    const value=src===temp?t:regs[src]
    ask(board(),'现在写 '+ids[dst]+'，从哪里取？',src===temp?'t':ids[src],
      ids.map(r=>[r,r]).concat([['t','暂存']]),
      '这次要送入旧的 '+original[src]+'。','最后一次要用已经备份的那份旧值，其他时候从还没有被覆盖的寄存器取。')
    regs[dst]=value
  }
  end(board(),'完成，共 '+(n+1)+' 次移动。','换一个保存起点。指令的次序会变，最终寄存器里的数应当相同。')
})
