window.paperLab('relocate',[
  ['调用者大小',[['36','36 字节'],['32','32 字节'],['49','49 字节']]],
  ['整体平移',[['0','不移动'],['4096','加 0x1000']]]
],({strip,row,cells,quiz,end},length,bias)=>{
  const start=4096+Number(bias),len=Number(length),p=start+12
  const next=p+4,s=start+Math.ceil(len/16)*16
  const hex=n=>'0x'+n.toString(16).toUpperCase()
  const board=strip('调用者从 '+hex(start)+' 开始','占 '+len+' 字节')+
    row('第一处空位',hex(start+len))+row('求和函数在下一节开头','16 字节对齐')
  quiz(board,'链接器要先填几字节的空隙？',s-start-len,[0,4,12,15,16],
    '下一个允许的起点是 '+hex(s)+'。','把大小除以 16，有余数才要补齐。')
  const record=board+cells([['指令起点',hex(p-1)],['字段 P',hex(p)],['目标 S',hex(s)]])
  quiz(record,'字段长 4 字节。处理器以哪里为位移基准？',next,[p-1,p,next].map(x=>[x,hex(x)]),
    '本题使用读完字段后的地址。','从 P 开始数四个字节，再向前一格。')
  const d=s-next
  quiz(record+row('下一条指令',hex(next)),'按字节填入多大的正位移？',d,[d-4,d,d+4,d+5],
    '目标减去基准，等价于 S − 4 − P。','结果再加下一条指令地址，必须恰好落到目标。')
  end(record+row('回算',hex(next)+' + '+d+' = '+hex(s)),'位移为 '+d+' 字节。',
    '整体平移时两端增加同样的数。改动调用者长度，试着让目标跨过一个对齐边界。')
})
