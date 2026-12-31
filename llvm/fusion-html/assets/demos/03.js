// One fixed source program, several calls. The instruction bytes are from the LLVM 18.1.8
// AArch64 run in README.md. Editing s and x changes the trace, never the object code.
(() => {
  const {step,text,box,arrow,path,cells}=window.demoArt
  const instructions=['bic  w8, w1, w1, asr #31','add  w0, w8, w0','ret']
  const words=[0x0aa17c28,0x0b000100,0xd65f03c0]
  const hex=n=>(n>>>0).toString(16).padStart(8,'0')
  const bytes=word=>[0,8,16,24].map(k=>hex(word>>>k).slice(-2))
  function list(head,rows,hot=-1){
    return text(180,16,head,18,'teal')+rows.map((v,i)=>box(4,40+i*44,352,40,v,
      i===hot?'hot':'',17)).join('')
  }
  const source=hot=>list('C · examples/step.c',['int step(int s, int x) {','if (x > 0)','s = s + x;','return s;','}'],hot)
  const machine=hot=>list('AArch64 · 三条指令',instructions,hot)+text(180,216,'w0 装 s，w1 装 x，w8 是临时位置',17,'muted')
  function run(s,x){
    const positive=x>0,sum=positive?s+x:s,mask=x>>31,part=x&~mask,result=part+s
    const steps=[],label='('+s+', '+x+')'
    const add=(...args)=>steps.push(step(...args))
    const args=cells(8,64,344,44,['s = '+s,'x = '+x],1)
    add('给同一段程序换一组参数','先在纸上猜 step'+label+' 的返回值。编译时保留两种可能，执行时才知道走哪条路。',source(1),
      text(180,24,'本次调用　step'+label,20,'teal')+args+text(180,148,'x 是正数才加入 s',19)+box(40,188,280,48,'返回值　？','dim'))
    add('词法分析 · 认出比较和赋值','第 5 章把字符切成词。这里 s 在赋值号两边各出现一次，扫描器暂时都把它交成名字。',
      source(2),text(180,28,'条件中的三个词',18,'teal')+cells(40,56,280,40,['x','>','0'],1)+
      text(180,140,'语句中的六个词',18,'teal')+cells(4,172,352,40,['s','=','s','+','x',';'],1)+text(180,236,'等号赋值，分号结束语句',16,'muted'))
    const tree=text(180,16,'语句树 · 省去表达式内部节点',17,'teal')+
      path('M156 72V88H96V108 M204 72V88H264V108 M80 148V168H64V192 M112 148V168H208V192')+
      box(116,36,128,36,'函数体')+box(40,108,112,40,'if')+box(192,108,144,40,'return s','hot')+
      box(8,192,112,40,'x > 0')+box(136,192,144,40,'s = s + x')
    add('语法分析 · return 是谁的孩子','第 9 章关心父子关系。即使条件不成立，也要执行 return。它和 if 在同一层。',source(3),tree)
    add('语义分析 · 同一个 s 的两种用法','第 17、18 章把名字连到声明并检查类型。左边要能写，右边先取原值。实际参数只用来检验含义。',source(2),
      text(180,16,'形参　int s　　int x',18,'teal')+cells(4,48,352,44,['s','=','s','+','x'],['hot','','ok','','ok'])+
      text(180,128,'左边的 s 指向写入位置',18)+
      box(16,160,328,44,'右边若执行，读 '+s+' 和 '+x,'ok')+text(180,236,'两个操作数都是 int',16,'muted'))
    const route=positive?'add':'entry'
    const cfg=text(180,16,'控制流图 · 橙色标出本次路径',18,'teal')+
      path('M148 72V92H84V108',positive?'accent':'muted')+arrow(84,108,84,124,positive?'accent':'muted')+
      path('M84 160V176H148V188',positive?'accent':'muted')+arrow(148,188,148,204,positive?'accent':'muted')+
      path('M212 72V92H280V176H212V188',positive?'muted':'accent')+arrow(212,188,212,204,positive?'muted':'accent')+
      box(104,36,152,36,'entry','ok')+box(12,124,144,36,'add',positive?'hot':'dim')+box(104,204,152,36,'join','ok')+
      text(48,100,'真',16)+text(316,132,'假',16)
    add('LLVM IR · 先比较，再选边','用第 3 章手写的 step.ll 给块命名。第 25 章把分支连成图。这次从 '+route+' 进入 join。',cfg,
      list('沿一条路径试跑',['%s = '+s+'　　 %x = '+x,'%pos = icmp sgt i32 %x, 0',x+' > 0　→　'+(positive?'真':'假'),positive?'%y = '+s+' + '+x+' = '+sum:'跳过加法，%y 没有执行'],2))
    add('SSA · φ 按刚刚走过的边取值','第 32 章的 φ 按前驱选一份值。即使另一边没有算过 %y，也不影响直接从 entry 过来的情况。',cfg,
      list('join 中的 φ',['[ %s, %entry ]　→　'+s,'[ %y, %add ]　→　'+(positive?sum:'未执行'),'本次来自 '+route,'ret i32 '+sum],positive?1:0))
    add('优化 · 把两条路合成一个式子','当 x 非正时加零，正时加 x。这两种情况覆盖所有输入。这里展示 LLVM 18.1.8 对本例的优化结果。',source(1),
      list('优化后的 IR · 简写',['%p = llvm.smax.i32(x, 0)','%p = '+Math.max(x,0),'%r = add nsw i32 %p, %s','%r = '+Math.max(x,0)+' + '+s+' = '+sum],1))
    add('指令选择 · 取出符号位','把 32 位 x 算术右移 31 位，最左边的符号位会铺满结果。图上每个十六进制数字代表四位。',machine(0),
      list('先看 bic 的最后一个操作数',['w1 = 0x'+hex(x),'符号位　'+(x<0?'1':'0'),'w1 asr #31','掩码　0x'+hex(mask)],3))
    add('寄存器 · 清掉掩码标出的位','bic 执行按位清除，即 x 与掩码的反码做按位与。负数的所有位被清零，非负数原样保留。',machine(0),
      list('算出临时寄存器 w8',['w1　　 0x'+hex(x),'反码　 0x'+hex(~mask),'按位与　0x'+hex(part),'w8 = '+part],3))
    add('寄存器 · 读完旧 w0 再覆盖','add 取两个源寄存器再写入目的寄存器。形参 s 的旧值以后不再需要，w0 可以直接交出返回值。',machine(1),
      list('计算返回值',['旧 w0 = '+s,'w8 = '+part,'新 w0 = '+part+' + '+s,'返回 '+result],3))
    let dump=text(180,16,'地址递增 → 小端字节',18,'teal')
    words.forEach((w,i)=>{
      dump+=text(12,48+i*68,'+'+4*i+'　指令字 0x'+hex(w),16,'muted','start')+cells(12,64+i*68,336,36,bytes(w),i===0?0:-1,17)
    })
    add('机器码 · 三条指令占十二个字节','对照第 48 章。0x0aa17c28 在小端目标上先放最低字节 28。换输入不会改变这十二个字节。',machine(0),dump)
    add('核对 C、SSA 和目标指令','当前例子返回 '+result+'。试试 x 为零、负数和正数。ret 把控制权交还调用者，w0 里的结果应当与 C 一致，寄存器里的中间值会变。',source(3),
      list('step'+label+' · 同一次调用',['C　'+sum,'φ　'+sum,'优化后　'+(s+Math.max(0,x)),'AArch64　w0 = '+result],3))
    return {label,steps}
  }
  window.lessonDemo({title:'一次调用，从 C 走到机器码',intro:'沿着 step(s, x) 找出同一个返回值。输入会改变执行路径，编译出的三条指令保持不变。可对照第 25、32、40 和 48 章。',
    cases:[run(3,5),run(3,-2),run(3,0),run(-7,2)],
    custom:{prompt:'输入 s 和 x，用空格隔开。每个数在 −999 到 999 之间。',initial:'4 5',run:value=>{
      const match=/^(-?\d{1,3})[ ,，]+(-?\d{1,3})$/.exec(value.replaceAll('−','-'))
      if(!match)throw Error('请填两个整数，例如 3 -2。每个数的绝对值至多为 999。')
      return run(+match[1],+match[2])
    }}})
})()
