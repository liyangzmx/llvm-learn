window.paperLab('overlap',[
  ['写入起点',[2,4,0,3,1].map(v=>[v,'+'+v])],
  ['写入宽度',[4,2,1].map(v=>[v,v+' 字节'])]
],({row,strip,cells,ask,end},input,width)=>{
  const lo=+input,hi=lo+Number(width),bytes=[0,1,2,3,4,5,6,7]
  const w=k=>lo<=k&&k<hi,hit=bytes.filter(k=>k<4&&w(k))
  const board=strip('第一次读 [0, 4)','中途写 ['+lo+', '+hi+')')+
    cells(bytes.map(k=>['+'+k,(k<4?'读':'')+(w(k)?'写':'')||'·']),-1,4)
  ask(board,'哪些读过的字节会被写入覆盖？',hit,bytes,'按字节访问一个 8 字节缓冲区，下界含、上界不含。','找同时在两个区间内的位置。刚好落在右端的字节不算。')
  const n=board+row('重叠长度',hit.length+' 字节')
  ask(n,'只凭范围，第二次同样的读能用旧数吗？',hit.length?'no':'yes',[['no','还不能保证'],['yes','可以']],
    '普通内存，期间没有其他改动，写入的内容未知。','不要求起点相同。只要有一个被读到的字节可能改变，就需要更多证据。')
  end(n,hit.length?'重叠偏移　'+hit.join('、'):'互不重叠。','把写入改成一个字节，移到 +3 和 +4 各试一次。比较两个左端点的差还不够。')
})
