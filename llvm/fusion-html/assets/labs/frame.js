window.paperLab('frame',[
  ['对象顺序',[['slot','先放溢出槽'],['array','先放数组']]],
  ['数组占用',[['8','8 字节'],['16','16 字节']]]
],({strip,row,cells,quiz,end},order,size)=>{
  const items=[['R4',8,8],['LR',8,8],['溢出槽',4,4],['数组',Number(size),8]]
  if(order==='array')items.push(items.splice(2,1)[0])
  let p=0,occupied=0
  const up=(n,a)=>Math.ceil(n/a)*a
  const laid=[],board=()=>strip('旧 SP = 4096','帧对齐 16')+laid.join('')+row('第一个空偏移',p)
  for(const [name,len,align] of items){
    const start=up(p,align)
    quiz(board()+strip(name+' 占 '+len+' 字节','对齐 '+align),name+' 最早可从哪个偏移开始？',start,
      [...new Set([Math.max(0,p-4),p,p+4,p+8])],
      '起点加上 '+len+'，得到下一个空偏移 '+(start+len)+'。','从第一个空位向后寻找 '+align+' 的倍数，不要压住前一项。')
    if(start>p)laid.push(row('内部填充',p+'～'+(start-1)))
    occupied+=len
    p=start+len
    laid.push(row(name,start+'～'+(p-1)))
  }
  const total=up(p,16),sp=4096-total
  quiz(board(),'调用前的新 SP 至多为多少？',sp,[4048,4056,4064,4068],
    '栈向低地址生长。4096 减去 '+total+'，得到 '+sp+'。','先把整个帧的长度向上补到 16 的倍数。')
  end(board()+cells([['内部补齐',p-occupied],['末尾补齐',total-p],['新 SP',sp]]),
    '整帧 '+total+' 字节，填充 '+(total-occupied)+' 字节。','R4 存在 '+sp+' 开始的八个字节里。换一下顺序，看看填充去了哪里。')
})
