(() => {
  'use strict'
  const {step,text,box,cells,arrow}=window.demoArt
  const hex=(v,n=4)=>'0x'+v.toString(16).toUpperCase().padStart(n,'0')
  const bits=(v,n)=>v.toString(2).padStart(n,'0')
  function run(label,regs,little){
    const steps=[],fields=['操作码','目的','左源','右源','保留'],width=[4,2,2,2,6],shift=[12,10,8,6,0]
    const values=[1,...regs,0],source='ADD '+regs.map(r=>'r'+r).join(', ')
    let word=0
    const record=(i,title,note,extra,invalid=false)=>{
      let code=text(8,18,source,19,'ink','start',700)+text(352,18,little?'小端':'大端',16,'teal','end')
      let x=8
      for(let j=0;j<5;j++){
        const w=width[j]*18+8,active=j===i
        const tone=active?'hot':j>i?'dim':'ok'
        code+=text(x+w/2,62,fields[j],16,active?'accent':'muted')
        code+=box(x,84,w,44,j>i?'·':active&&invalid?'×':bits(values[j],width[j]),tone,17)
        code+=text(x+w/2,152,(shift[j]+width[j]-1)+'–'+shift[j],15,'muted')
        x+=w+4
      }
      code+=box(8,184,344,52,'当前指令字　'+hex(word),invalid?'dim':'ok',20)
      let memory=text(180,18,'按地址从低到高读两个字节',17,'teal','middle',670)
      memory+=text(92,62,'地址 p',16,'muted')+text(268,62,'地址 p + 1',16,'muted')
      const bytes=[word&255,word>>>8]
      if(!little)bytes.reverse()
      memory+=cells(8,84,344,44,i<5?['·','·']:bytes.map(v=>hex(v,2)),i<5?['dim','dim']:['ok','ok'],21)
      if(i>=5)memory+=arrow(180,134,180,162)
      memory+=box(8,172,344,64,extra,invalid?'hot':i<5?'':'ok',17)
      steps.push(step(title,note,code,memory))
    }
    record(-1,'先查手册里的位号','本章的教学机器用 16 位表示加法。左端是第 15 位。三只寄存器各分两格，最右六格保留为零。','先填位域，再安排字节')
    for(let i=0;i<5;i++){
      const v=values[i],n=width[i]
      if(v>=2**n){
        record(i,'拒绝无法表示的寄存器','编号 '+v+' 的二进制是 '+bits(v,n)+'，超过两位。若只取末两位就会误选 r'+(v&3)+'，因此停止编码，不写出任何字节。','r'+v+' 超出 r0～r3 的范围',true)
        return {label,steps}
      }
      const part=v<<shift[i]
      word|=part
      record(i,'填入'+fields[i]+' '+bits(v,n),'把 '+v+' 写成 '+n+' 位，左移 '+shift[i]+' 位得到 '+hex(part)+'。各字段互不重叠，按位或合并后得到 '+hex(word)+'。',v+' << '+shift[i]+'　=　'+hex(part))
    }
    const bytes=[word&255,word>>>8]
    if(!little)bytes.reverse()
    record(5,'按'+(little?'小':'大')+'端次序写出','最低地址先放'+(little?'低':'高')+'八位。切换字节序不会颠倒每个字节内部的位，也不会改变寄存器编号。',bytes.map(v=>hex(v,2)).join('　→　'))
    const [lo,hi]=little?bytes:bytes.slice().reverse()
    const read=lo+(hi<<8),decoded=[10,8,6].map(n=>(read>>>n)&3)
    if(read!==word||decoded.some((r,j)=>r!==regs[j]))throw Error('register decode')
    record(6,'从内存反推寄存器','高字节乘 256 再加低字节，拼回 '+hex(read)+'。分别右移 10、8、6 位后与 3 按位相与，两位一组取回三个编号。','回读　'+decoded.map(v=>'r'+v).join('，'))
    return {label,steps}
  }
  window.lessonDemo({title:'把 ADD 拼成两个字节再读回来',intro:'先逐个填入寄存器编号，再选择哪个字节放在低地址。试试把最后的输入换成 r4，观察编码在哪一步停下。',
    cases:[run('小端',[1,2,3],true),run('大端',[1,2,3],false),run('交换输入',[1,3,2],true),run('右源 r4',[1,2,4],true)],
    custom:{prompt:'小端编码。用空格分隔目的、左源、右源的编号。可故意填入 4 观察失败。',initial:'3 0 1',run:s=>{
      if(!/^[0-4]\s+[0-4]\s+[0-4]$/.test(s))throw Error('依次填写三个编号，每项 0～4，例如 3 0 1。')
      return run(s,s.split(/\s+/).map(Number),true)
    }}})
})()
