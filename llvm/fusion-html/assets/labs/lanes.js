window.paperLab('lanes',[
  ['数组长度',[['10','10 项'],['8','8 项'],['3','3 项'],['0','空数组']]],
  ['每组宽度',[['4','4 项'],['2','2 项']]]
],({strip,row,cells,quiz,end},length,width)=>{
  const a=[3,-2,0,5,4,7,-1,6,2,-9].slice(0,Number(length))
  const k=Number(width),lanes=Array(k).fill(0)
  const full=a.length-a.length%k
  const board=()=>strip('n = '+a.length,'一次读 '+k+' 项')+cells(lanes.map((s,j)=>['通道 '+j,s]))
  quiz(board(),'完整分组一共能处理几个元素？',full,[...new Set([0,2,3,4,8,10,12])],
    '能放下 '+Math.floor(a.length/k)+' 个完整组。','只数整组里的元素。读完最后一组也不能越过 n。')
  for(let i=0;i<full;i+=k){
    const part=a.slice(i,i+k),indexes=part.map((_,j)=>j)
    quiz(board()+cells(part.map((v,j)=>['a['+(i+j)+']',v])),'本轮哪些通道的和会增大？',indexes.filter(j=>part[j]>0),indexes,
      '各通道只接收本列的正数。','按本组内的编号作答，从 0 数起。')
    part.forEach((v,j)=>{lanes[j]+=Math.max(0,v)})
  }
  const subtotal=lanes.reduce((a,b)=>a+b,0),tail=a.slice(full)
  const after=board()+row('还没处理的元素',tail.join('、')||'无')
  quiz(after,'先合并各通道，暂不算尾部。现在合计多少？',subtotal,[...new Set([subtotal,0,3,8,14,25,27])],
    '每列累积量都要加进来，不能丢掉其中一列。','把上面的通道和相加，尾部单独留到下一步。')
  const total=tail.reduce((s,v)=>s+Math.max(0,v),subtotal)
  end(after,'尾部另加 '+(total-subtotal)+'，返回 '+total+'。','宽度影响完整组和尾部各承担多少项。切换宽度核对总和。')
})
