window.paperLab('bytes',[
  ['下标 i',[['1','1　读 −2'],['0','0　读 3'],['3','3　读 5']]],
  ['存放顺序',[['le','小端'],['be','大端']]]
],({strip,row,cells,quiz,end},index,order)=>{
  const i=Number(index),v=[3,-2,0,5][i],addr=4096+4*i
  const hex=n=>n.toString(16).toUpperCase().padStart(2,'0')
  const low=[0,8,16,24].map(k=>hex((v>>>k)&255))
  const bytes=order==='le'?low:low.slice().reverse()
  const start=strip('基址 4096','int 占 4 字节')+cells([3,-2,0,5].map((v,j)=>['a['+j+']',v]),i)
  quiz(start,'这四个字节从哪里读起？',addr,[4096,4097,4100,4108],
    '先把元素个数乘以 4，再加上 4096。','下标每增加 1，地址就增加一个 int 的大小。')
  const board=start+cells(bytes.map((b,j)=>[addr+j,b]))+row('字节按地址递增排列',order==='le'?'小端':'大端')
  quiz(board,'寄存器的最低 8 位取自哪个地址？',order==='le'?addr:addr+3,[0,1,2,3].map(j=>addr+j),
    '小端把最低字节放在低地址，大端把最低字节放在高地址。','注意地址方向，两个相同的 FF 也各有位置。')
  const word=low.reverse().join(''),sign=v<0?'FFFFFFFF':'00000000'
  quiz(board+row('32 位，从高位往低位读',word),'按有符号数扩至 64 位，要在左边补什么？',sign,['FFFFFFFF','00000000'],
    '最高位决定填 1 还是填 0，每个 F 都代表四个 1。','查看 32 位数最左侧的十六进制数字是否达到 8。')
  end(row('符号扩展',sign+word)+row('零扩展','00000000'+word),
    '读出 '+v+'，地址仍为 '+addr+'。',v<0?'零扩展得到 4294967294。符号扩展才保住 −2。':'这里符号位为 0。改读 a[1] 再比较两种扩展。')
})
