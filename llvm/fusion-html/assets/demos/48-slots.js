(() => {
  'use strict'
  const {step,text,box,path,cells,arrow}=window.demoArt
  const hex=n=>'0x'+n.toString(16)
  const byte=n=>(n&255).toString(16).padStart(2,'0')
  const start=7,base=start+1,fileStart=0x40
  // The two insertions are anchored to original operations, even after the first one moves the call.
  function layout(before,after){
    const slots=[]
    function insert(n,where){
      for(let i=0;i<n;i++){
        const op=i%2?'续':i+1<n?'宽':'单'
        slots.push({op,where})
      }
    }
    for(const op of ['跳','+2','+3','+4','+5','调用','+6','出口']){
      if(op==='+4')insert(before,'前')
      if(op==='+6')insert(after,'后')
      slots.push({op})
    }
    const find=op=>start+slots.findIndex(s=>s.op===op)
    return {slots,call:find('调用'),target:find('出口')}
  }
  function grid(title,model,focus=[],where=''){
    let svg=text(180,14,title,17,'ink','middle',700)
    for(const [i,s] of model.slots.entries()){
      const n=start+i,x=6+(i%8)*44,y=53+Math.floor(i/8)*63
      const active=focus.includes(n)||(where&&s.where===where)
      const tone=active?'hot':s.where?'ok':''
      svg+=text(x+20,y-13,n,15,active?'accent':'muted','middle',active?750:500)
      svg+=box(x,y,40,34,s.op,tone,16)
      if(s.op==='续')svg+=path('M'+(x+7)+' '+(y+28)+'h26',active?'accent':'teal',2,'3 2')
    }
    svg+=text(180,240,'宽、续合占两槽　·　单占一槽',15,'muted')
    return svg
  }
  function panel(heading,top,bottom,foot){
    return text(180,16,heading,18,'ink','middle',700)+
      box(8,44,344,54,top,'',18)+arrow(180,104,180,128)+
      box(8,134,344,54,bottom,'hot',18)+text(180,224,foot,16,'muted')
  }
  function bytes(heading,values,hot,meaning,result){
    return text(180,16,heading,18,'ink','middle',700)+
      text(180,54,'从低地址向高地址读八个字节',16,'muted')+
      cells(6,79,348,42,values,values.map((_,i)=>hot.includes(i)?'hot':''),17)+
      text(180,150,meaning,16,'muted')+box(8,182,344,52,result,'ok',18)
  }
  function run(label,before,after){
    const steps=[],old=layout(0,0),middle=layout(before,0),now=layout(before,after)
    const {call,target}=now,delta=target-base,section=call*8,file=fileStart+section
    const field=[byte(delta),byte(delta>>8)]
    const originalDelta=old.target-base,stale=base+originalDelta,landed=now.slots[stale-start]
    const count=n=>Math.floor(n/2)+' 条宽指令，'+(n%2)+' 条单槽指令'
    steps.push(step('先找跳转、调用和出口',
      '第 7 槽的跳转从下一槽 8 算起。对外调用要从代码节开头按字节定位。猜一猜，调用前插 '+before+' 槽、调用后插 '+after+' 槽，两个数字会怎样变？',
      grid('原布局　·　每槽八字节',old,[7,12,14]),
      panel('先算出原来的两个数','跳转位移　14 − 8 = 6 槽','调用节偏移　12 × 8 = 0x60','跳转按槽数，重定位位置按字节数')))
    steps.push(step('在原第 10 槽之前插入 '+before+' 槽',
      (before?'在加四之前插入 '+count(before)+'。原来的调用和出口都要让位。':'保持调用之前的布局。调用仍在第 12 槽。')+
      '宽指令的后一槽标为「续」，算长度要数它，跳转却不能单独进入它。',
      grid('第一处　·　调用之前',middle,[],'前'),
      panel('调用、出口一起移动','调用　12 + '+before+' = '+middle.call+' 槽','出口　14 + '+before+' = '+middle.target+' 槽',count(before))))
    steps.push(step('在调用之后再插入 '+after+' 槽',
      (after?'在原来的加六之前插入 '+count(after)+'。调用在插入点前，位置不再变化。':'调用和加六之间不增加指令。')+
      '从第 7 槽起，先横着读完一行，再从下一行左端接着数。',
      grid('第二处　·　调用之后',now,[],'后'),
      panel('这次只需重算出口','调用仍在第 '+call+' 槽','出口　'+middle.target+' + '+after+' = '+target+' 槽',count(after))))
    const error=landed.op==='续'?'落入宽指令的后半，不能从这里开始执行。':
      landed.op==='出口'?'这次位置没动，旧字段仍然有效。':'碰到「'+landed.op+'」，没有到达出口。'
    steps.push(step('如果不改原来的 06 00',
      '从第 8 槽再跨六格，仍到第 14 槽。'+error,
      grid('按旧位移回查第 14 槽',now,[stale]),
      panel('先试旧字段','下一槽 8 + 旧位移 6 = 14','槽 14　'+landed.op,'真正的出口在第 '+target+' 槽')))
    steps.push(step('重新填写条件跳转的两个字节',
      '目标槽号减下一槽号，得到 '+delta+'。按小端顺序先写低字节，再写高字节。后面的 06 仍然是比较常量。这里既不从第 7 槽减，也不乘八。',
      grid('从基准槽 8 到出口槽 '+target,now,[base,target]),
      bytes('第 7 槽　·　条件跳转',['15','00',...field,'06','00','00','00'],[2,3],
        '位移在第 3、4 个字节','位移　'+target+' − 8 = '+delta+' 槽')))
    steps.push(step('让重定位记录找到调用',
      '每槽八字节，从代码节起点向后跳过 '+section+' 个字节，恰好到达调用。记录指到操作码 85，后面的四个 ff 仍为占位。调用之后的插入量不参与这一步。',
      grid('从节起点定位调用槽 '+call,now,[call]),
      bytes('R_BPF_64_32　external',['85','10','00','00','ff','ff','ff','ff'],[0],
        '记录指到这八个字节的开头','节偏移　'+call+' × 8 = '+hex(section))))
    steps.push(step('从整个文件开头再找一次',
      '沿用本节例子的节表，.text 从文件偏移 0x40 开始。把节内偏移加上这个起点，才是逐字节查看文件时应跳过的长度。',
      grid('同一条调用，换一个起点',now,[call]),
      panel('节内字节位置 → 文件字节位置','节内 '+hex(section)+'，节起点 '+hex(fileStart),
        hex(fileStart)+' + '+hex(section)+' = '+hex(file),'在文件偏移 '+hex(file)+' 处应读到 85')))
    steps.push(step('反查两处落点',
      '位移 '+delta+' 槽（'+field.join(' ')+'），目标槽 '+target+'。调用槽 '+call+'，节内 '+hex(section)+'，文件 '+hex(file)+'。',
      grid('按新位移和新记录找回两条指令',now,[call,target]),
      panel('两条路分别验算','出口　8 + '+delta+' = '+target+' 槽',
        '调用　('+hex(file)+' − 0x40) ÷ 8 = '+call+' 槽','出口首字节为 95，调用首字节为 85')))
    return {label,steps}
  }
  window.lessonDemo({
    title:'把宽指令放到调用前后，哪几个数会变？',
    intro:'移动 BPF 指令，试着从跳转位移找回出口，再从重定位记录找回调用。注意有些槽只能算进长度，不能作为入口。',
    cases:[run('调用前两槽',2,0),run('调用后两槽',0,2),run('前一槽、后两槽',1,2)],
    custom:{prompt:'依次填调用前、调用后插入的槽数，各 0～8。每两槽放一条宽指令，余下一槽放单槽指令。',initial:'3 2',run:s=>{
      if(!/^[0-8]\s+[0-8]$/.test(s))throw Error('请输入两个 0～8 的整数，用空格分隔，例如 0 2。')
      return run(s,...s.split(/\s+/).map(Number))
    }}
  })
})()
