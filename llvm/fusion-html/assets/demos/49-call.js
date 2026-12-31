(() => {
  'use strict'
  const {box,text,arrow,step}=window.demoArt
  function run(input){
    if(!/^-?\d{1,9}$/.test(input))throw Error('请输入带正负方向的字节差，至多九位十进制数。正数不带加号。')
    const delta=Number(input), imm=delta/4, aligned=Number.isInteger(imm)
    const fits=aligned&&imm>=-(2**25)&&imm<2**25
    const fmt=x=>'0x'+x.toString(16).padStart(8,'0').toUpperCase()
    const pc=0x40000000, target=pc+delta, steps=[]
    const left=text(180,19,'小端 AArch64，直接调用')+
      box(29,44,302,44,'当前指令　'+fmt(pc))+
      arrow(180,91,180,143,'accent')+text(200,117,'位移',16,'accent','start')+
      box(29,148,302,44,'目标　'+fmt(target))+
      text(180,223,'目标减当前 = '+delta,17)
    function emit(t,n,rows){
      const right=text(180,19,'保留高六位，修正低 26 位')+
        rows.map((v,j)=>box(9,45+50*j,342,41,v,j===rows.length-1?'hot':'',17)).join('')
      steps.push(step(t,n,left,right))
    }
    const lines=['原指令  0x94000000']
    emit('从这条 bl 的地址量起','假定加数为零，目标已确定，无需跳板。这里的基准是当前指令地址。图中箭头只表示计算关系，目标也可以在前面。',lines)
    lines.push(delta+' ÷ 4 = '+imm)
    emit('四个字节合为一步','指令按四字节对齐。若商不是整数，低两位无法放进这个立即数。',lines)
    if(!fits){
      lines.push(aligned?'超出有符号 26 位':'不是四的倍数')
      emit(aligned?'位移超出范围':'目标没有对齐',aligned?'商必须从 −33554432 到 33554431。实际链接时可能需要跳板，这里拒绝截断。':'直接舍弃低两位会跳到另一个地址。这里保留原字节并报错。',lines)
    }else{
      const bits=imm&0x3ffffff, word=0x94000000+bits, bytes=[0,8,16,24].map(s=>fmt((word>>>s)&255).slice(-2)).join(' ')
      lines.push('指令字  '+fmt(word))
      emit('把商写进低 26 位','商为 '+imm+'，在有符号 26 位范围内。'+(imm<0?'负数用 26 位补码，等于在商上加 67108864。':'高六位的操作码保持原样。'),lines)
      lines.push('低地址先放  '+bytes)
      const recovered=pc+((word<<6)>>6)*4
      emit('反解回 '+fmt(recovered),'从 '+fmt(word)+' 读回低 26 位并按符号扩展，乘 4 加回当前地址。要检查具体字节的顺序，再从低地址向高地址读。',lines)
    }
    return {label:delta+' 字节',steps}
  }
  window.lessonDemo({title:'给 bl 填一次正向或反向位移',intro:'从正文的 AArch64 调用现场出发，换一个假设的装入地址。分别试向前、向后和未对齐的目标，再从指令字读回目的地。',
    cases:['12','-4','6','134217728'].map(run),custom:{prompt:'输入目标地址减去当前 bl 地址的字节数，十进制整数，最多九位。',initial:'-134217728',run}})
})()
