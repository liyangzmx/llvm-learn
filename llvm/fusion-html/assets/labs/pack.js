window.paperLab('pack',[
  ['教学指令',[['123','ADD r1,r2,r3'],['132','ADD r1,r3,r2'],['033','ADD r0,r3,r3']]],
  ['写入方式',[['le','小端'],['be','大端']]]
],({strip,row,cells,quiz,end},input,order)=>{
  const fields=['目的','左源','右源'],bits=['0001','??','??','??','000000']
  const op='ADD '+[...input].map(v=>'r'+v).join(',')
  const board=()=>strip(op,'保留位写 0')+row('位 15 → 位 0',bits.join(' '))
  let word=0x1000
  const hex=(v,n)=>v.toString(16).toUpperCase().padStart(n,'0')
  for(let i=0;i<3;i++){
    const shift=10-2*i,val=Number(input[i]),part=val<<shift
    quiz(board()+row(fields[i]+' r'+val,'位 '+(shift+1)+'～'+shift),
      '该字段单独贡献多少？',part,[0,1,2,3].map(j=>[j<<shift,'0x'+hex(j<<shift,4)]),
      '寄存器编号 '+val+' 左移 '+shift+' 位。','先把编号写成两位二进制，再在右边补 '+shift+' 个零。')
    bits[i+1]=val.toString(2).padStart(2,'0')
    word|=part
  }
  const bytes=[hex(word&255,2),hex(word>>8,2)]
  if(order==='be')bytes.reverse()
  quiz(board()+row('合起来','0x'+hex(word,4)),'按所选字节序，哪个字节先写进低地址？',bytes[0],bytes.slice().sort(),
    '端序只安排字节的先后。','把四个十六进制数字从中间切开，右半份是低字节。')
  end(board()+cells([['地址 0',bytes[0]],['地址 1',bytes[1]]]),'指令字为 0x'+hex(word,4)+'。',
    '依次读到 '+bytes.join('、')+'。试着交换两个源。即使相加结果相同，编码也可能不同。')
})
