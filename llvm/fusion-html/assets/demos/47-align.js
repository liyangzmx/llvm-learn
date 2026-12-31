(() => {
  'use strict'
  const {box,cells,text,step}=window.demoArt
  function run(input){
    if(!/^[1-4]\s+[48]$/.test(input))throw Error('请写溢出槽个数 1～4，空格后写数组要求的对齐 4 或 8。')
    const [n,a]=input.split(/\s+/).map(Number), steps=[]
    const first=16+4*n, base=Math.ceil(first/a)*a, size=Math.ceil((base+8)/16)*16
    const fields=[[0,8,'R4'],[8,16,'LR'],[16,first,'槽'],[first,base,'补'],[base,base+8,'数'],[base+8,size,'尾']]
    const frames=[
      ['留出两只寄存器的位置','每行 16 字节，每格 4 字节。R4 和 LR 各占两格，下一空位是相对新 SP 的偏移 16。',16],
      ['放入 '+n+' 个溢出槽','一格一个，每个槽从 4 的倍数开始。下一空位是 16 + 4 × '+n+' = '+first+'。',first],
      ['数组从偏移 '+base+' 开始','向上找第一个能被 '+a+' 整除的数。'+(base===first?'这里已经对齐，不用填洞。':'先留出 '+(base-first)+' 字节，再放下 8 字节数组。'),base+8],
      ['栈帧共 '+size+' 字节','假定原 SP 按 16 对齐，整个帧也向上补齐到 16 的倍数。内部填充 '+(base-first)+' 字节，尾部 '+(size-base-8)+' 字节。',size]
    ]
    for(let i=0;i<4;i++){
      const [title,note,end]=frames[i]
      let left=text(180,19,'偏移从新 SP 开始，单位为字节',17)
      for(let r=0;r<3;r++){
        const y=48+r*60, off=16*r
        left+=text(33,y+22,'+'+off,16)
        const row=[0,4,8,12].map(offset=>off+offset)
        const names=row.map(p=>p>=end?'·':fields.find(([s,e])=>p>=s&&p<e)[2])
        left+=cells(67,y,280,44,names,row.map(p=>p>=end?'dim':p>=(i?frames[i-1][2]:0)?'hot':''))
      }
      left+=text(180,238,'补为内部填充，数为数组，尾为尾部填充',15)
      let right=text(180,19,'下一空位 '+end,18)
      const lines=['保存  0～15','溢出槽  16～'+(first-1),'数组  '+base+'～'+(base+7),'整帧  0～'+(size-1)]
      for(let j=0;j<=i;j++)right+=box(25,45+j*52,310,42,lines[j],i===j?'hot':'')
      steps.push(step(title,note,left,right))
    }
    return {label:n+' 槽，对齐 '+a,steps}
  }
  window.lessonDemo({title:'栈帧里空出的四个字节去哪了？',intro:'先放两只寄存器，再分配溢出槽和 8 字节数组。试着多留一个槽，看函数是否一定需要更多栈空间。',
    cases:['1 8','2 8','3 4'].map(run),custom:{prompt:'写 4 字节溢出槽的个数（1 到 4）以及数组的对齐要求（4 或 8 字节），用空格分隔。',initial:'3 8',run}})
})()
