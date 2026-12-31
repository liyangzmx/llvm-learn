window.paperLab('lanes',[
  ['数组长度',[['10','10 项'],['7','7 项'],['8','8 项'],['3','3 项'],['0','空数组']]],
  ['每轮处理',[['4','一组 4 项'],['pair','两组各 4 项，按实验 IR'],['2','一组 2 项']]]
],({strip,row,cells,quiz,end},length,width)=>{
  const a=[3,-2,0,5,4,7,-1,6,2,-9].slice(0,Number(length))
  const paired=width==='pair',k=paired?4:Number(width),stride=paired?8:k
  const sums=Array.from({length:stride/k},()=>Array(k).fill(0))
  const full=a.length-a.length%stride
  const board=()=>strip('n = '+a.length,'每轮需 '+stride+' 项')+
    sums.map((v,j)=>cells(v.map((s,i)=>[(paired?(j?'乙':'甲'):'通道')+i,s]))).join('')
  quiz(board(),'完整轮次一共能处理几个元素？',full,[0,2,3,4,6,7,8,10],
    '能放下 '+Math.floor(a.length/stride)+' 个完整轮次。','每一轮都要能读足 '+stride+' 个元素。只问整轮处理的总数。')
  for(let i=0;i<full;i+=k){
    const laneSet=(i%stride)/k,lanes=sums[laneSet]
    const part=a.slice(i,i+k),indexes=part.map((_,j)=>j)
    quiz(board()+cells(part.map((v,j)=>['a['+(i+j)+']',v])),
      (paired?(laneSet?'乙组':'甲组'):'本轮')+'哪些通道的和会增大？',indexes.filter(j=>part[j]>0),indexes,
      '各通道只接收本列的正数。','按本组内的编号作答，从 0 数起。')
    part.forEach((v,j)=>{lanes[j]+=Math.max(0,v)})
  }
  const merged=sums[0].map((x,i)=>x+(paired?sums[1][i]:0))
  if(paired&&full)quiz(board(),'先逐列相加。第 3 号通道合并后是多少？',merged[3],[0,5,6,11,25],
    '通道从 0 开始编号，第 3 号在最右端。','只把甲 3 与乙 3 加起来。')
  const subtotal=merged.reduce((a,b)=>a+b,0),tail=a.slice(full)
  const after=board()+(paired&&full?row('逐列和',merged.join('、')):'')+
    row('还没处理的元素',tail.join('、')||'无')
  quiz(after,'先合并各通道，暂不算尾部。现在合计多少？',subtotal,[0,3,8,14,19,25,27],
    '每列累积量都要加进来，不能丢掉其中一列。','把上面的通道和相加，尾部单独留到下一步。')
  const total=tail.reduce((s,v)=>s+Math.max(0,v),subtotal)
  if(tail.length)quiz(after+row('通道合计',subtotal),'把尾部正数也加进来，最终返回多少？',total,[0,3,8,14,19,25,27],
    '尾部负数和零不增加总和。','每个数只处理一次。余下的元素不再重分组。')
  end(after,'尾部另加 '+(total-subtotal)+'，返回 '+total+'。',
    '每轮处理的项数影响整轮和尾部各承担多少项。试试长度 7，一组和两组的答案应该相同。')
})
