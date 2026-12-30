(() => {
  'use strict'
  // Each row tracks one physical location. Discarded names do not mean the bits are erased.
  const text=(x,y,label,size=18,color='ink',anchor='middle',weight=550)=>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" style="fill:var(--${color})">${label}</text>`
  function draw(names,old,now,virtual,physical,focus,reason,small){
    const w=small?390:680,h=small?444:330
    const box=(x,y,width,height,on)=>`<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="8" stroke="var(--${on?'accent':'rule'})" stroke-width="${on?2:1}" fill="var(--${on?'tint':'panel'})"/>`
    const label=(x,y,key,value,on)=>box(x,y,small?w-24:318,67,on)+
      text(x+14,y+23,key,15,on?'accent':'muted','start')+text(x+14,y+51,value,19,'ink','start',690)
    let g=label(12,6,'要完成的操作',virtual,false)+label(small?12:350,small?81:6,'本次安排',physical,true)
    const y=small?180:107,x1=small?123:206,x2=small?302:514
    g+=text(16,y,'位置',16,'muted','start')+text(x1,y,'之前',16,'muted')+text(x2,y,'之后',16,'muted')
    names.forEach((name,i)=>{
      const top=y+12+i*(small?49:43),on=focus.includes(i)
      g+=box(12,top,w-24,small?44:38,on)
      const base=top+(small?28:25)
      g+=text(22,base,name,17,'teal','start',720)
      g+=text(x1,base,old[i],17,'ink')
      g+=text((x1+x2)/2,base,on?'→':'·',21,on?'accent':'muted')
      g+=text(x2,base,now[i],17,on?'accent':'ink','middle',on?750:500)
    })
    g+=text(w/2,h-18,reason,small?16:18,'teal','middle',650)
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${virtual}，${physical}。${names.map((n,i)=>n+' '+now[i]).join('，')}">${g}</svg>`
  }
  function trace(label,names,initial){
    let prev=initial
    const steps=[]
    function add(title,note,virtual,physical,changes,reason){
      const now=prev.map((v,i)=>changes[i]??v)
      const args=[names,prev,now,virtual,physical,Object.keys(changes).map(Number),reason]
      steps.push({title,note,html:draw(...args,false),portrait:draw(...args,true)})
      prev=now
    }
    return {add,result:{label,steps}}
  }
  function assign(saveP,keepP){
    const label=saveP?'两只 · 暂存地址':keepP?'三只 · 保留旧地址':'三只 · 原题'
    const {add,result}=trace(label,['R0','R1',saveP?'槽 S':'R2'],['s = 3','v = 5','p = 4108'])
    add('先保住三份输入',saveP?'前一块已经把地址写到独立的 8 字节栈槽 S。这里不额外假设一只寄存器。':'最后一轮读到 5，部分和是 3，旧指针指向 4108。下一步要覆盖一只寄存器，哪一只不行？',
      '入口 · s，v，p',saveP?'p 已在内存':'p 占用 R2',{},'s 和 v 即将用完，p 还得留下')
    add('让新和接替旧和','读完 3 和 5 后才写回 8。v 在后面没有用途了。图中的空闲表示可以改写，硬件不用把它清零。',
      'u ← s + v','ADD32 R0, R0, R1',{0:'u = 8',1:'空闲'},'旧和与新和共用 R0')
    add('复用位置，省掉复制','下一步把 8 叫作 t。u 和 t 的位置相同，只改纸上的名字，处理器不必执行一条搬运指令。',
      't ← u','不发出指令',{0:'t = 8'},'R0 里的位没有改变')
    if(saveP)add('趁 R1 空闲把地址读回','若提前到加法前重载，R1 里的 5 就会丢失。现在把 4108 取回，栈槽也可以另作他用。',
      '重新取得 p','LD64 R1, [S]',{1:'p = 4108',2:'可复用'},'进入前多一次保存，此处多一次读取')
    const dst=saveP||keepP?1:2
    add(keepP?'新旧地址必须分开':'更新指针',keepP?'出口仍需 p。若直接覆盖 R2，后面要找的 4108 就丢了。让 q 占用刚刚空出来的 R1。':'读到旧地址后给它加 4，写回同一位置。4112 是尾后地址，只传递它，不从这里读数。',
      'q ← p + 4','ADD64 R'+dst+', R'+(saveP?1:2)+', 4',{[dst]:'q = 4112'},keepP?'R2 仍要带走 4108':'最后一次读后可以原址写回')
    add('核对出口',saveP?'R0 带走 8，R1 带走 4112。和三只寄存器的原题核对，数值相同，但中途多走了一趟内存。':'只看下一块还会使用的值。改变出口要求会改变分配结果，可以再切换一次案例进行对照。',
      keepP?'带走 t，q，p':'带走 t，q',keepP?'R0，R1，R2':'R0，R'+dst,{},saveP?'两只寄存器，另用一个栈槽':'没有额外的栈读写')
    return result
  }
  function llvm(){
    const {add,result}=trace('LLVM · 真实指派',['x8','w10','x9','w0'],['%22 = 4100','已用完','%23 = 3','%24 = 3'])
    add('对照 bb.4 的两份 MIR','选取第二轮。按寄存器改写前后的机器指令手算，数字采用第 40 章输入。此处先清位再减计数，最终汇编又调整过顺序。',
      '进入 bb.4','按 MIR 顺序推演',{},'百分号标虚拟名，左列是物理位置')
    add('同一条指令更新两处','LDRWpost 在原地址 4100 取得 −2 放入 w10，同时让 x8 指向 4104。图中只列出与分配有关的操作数。',
      'LDRWpost  %22 → %22, %17','x8 → x8, w10',{0:'%22 = 4104',1:'%17 = −2'},'地址和读数同时保留')
    add('两个虚拟名共用 w10','BICWrs 两次读取 %17 后，它的用途就结束了。过滤负数得到的新值 %18 仍写入 w10。这里换了值，和消去复制不同。',
      'BICWrs  %17, %17 → %18','w10, w10 → w10',{1:'%18 = 0'},'旧值 −2 用完，新值 0 接替')
    add('只有计数减一','SUBSXri 更新 x9 和条件标志。w10 里的 0 还得等下一次加法，不能在这里借用它。',
      'SUBSXri  %23 → %23','x9 → x9，更新标志',{2:'%23 = 2'},'w10 与 w0 同时活跃')
    add('写回部分和','ADDWrr 读 w10 和 w0 后把 0 + 3 写回 w0。数值恰好仍是 3。w10 到下一轮可以再接收数组元素。',
      'ADDWrr  %18, %24 → %24','w10, w0 → w0',{1:'已用完',3:'%24 = 3'},'x8、x9、w0 进入下一轮')
    return result
  }
  window.lessonDemo({title:'一个值到底放在哪只寄存器',intro:'沿每一行看操作前后的位置。箭头标记内容或用途发生变化的行。比较三只、两只和保留旧地址的安排，再把真实 MIR 的虚拟名对到物理寄存器。',
    cases:[assign(false,false),assign(true,false),assign(false,true),llvm()]})

  // Also allow a different, equally legal destination than the worked example.
  // The offline builder reads the cases above in a VM without a document.
  if(typeof document==='undefined')return
  const trial=document.getElementById('assign')
  const [s,v]=trial.querySelectorAll('input')
  const choices=Array.from(trial.querySelectorAll('button'))
  const result=trial.querySelector('.trial-result')
  const contents=['s = 3','v = 5','p = 4108']
  let dest=-1
  function check(){
    const needed=[s.checked,v.checked,true]
    const possible=needed.flatMap((keep,i)=>keep?[]:['R'+i])
    const fits=dest===3?!possible.length:!needed[dest]
    choices.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===dest))
      if(i<3)b.querySelector('b').textContent=i===dest?'u = 8':contents[i]
    })
    const op=dest===3?'暂不写入':'ADD32 '+(dest<0?'?':'R'+dest)+', R0, R1'
    result.querySelector('code').textContent=op
    result.dataset.state=dest<0?'ready':fits?'ok':'error'
    let note='选一个写入位置。每次都从 3、5、4108 重新试算。'
    if(dest===3)note=fits?'判断正确。三份旧值都要保留。可以先把一份存到栈里，或多给一只寄存器。':
      '还有位置可用。'+possible.join('、')+' 中的旧值在加法后不再需要。'
    else if(dest>=0)note=fits?
      '可以。先读 3 和 5，再用 8 覆盖已用完的 '+(dest===0?'s':'v')+'。'+(possible.length===2?'另一只输入寄存器也可以。':'其余两份旧值都还在。'):
      ['旧 s 丢了。再求 u − s 就会算成 8 − 8 = 0，应得 5。',
       '旧 v 丢了。再求 u − v 就会算成 8 − 8 = 0，应得 3。',
       '地址 p 丢了。下一次算 p + 4 会得到 12，应得 4112。'][dest]
    result.querySelector('span').textContent=note
  }
  choices.forEach((b,i)=>b.onclick=()=>{dest=i;check()})
  trial.onchange=check
  trial.hidden=false
})()
