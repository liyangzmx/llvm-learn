(() => {
  'use strict'
  const {step,text,box,cells,arrow}=window.demoArt

  // Apple Clang 17.0.0, arm64 macOS, -O0, examples/analysis/last.ll.
  // Follow the instructions in this listing. Only the starting address is invented.
  function run(limit){
    const steps=[],entry=4096,base=entry-16,mem={},r={w0:limit}
    const registers=['w0','w8','w9','w10']
    let sp=entry,block='入口',round=0,flags
    const lt=()=>flags.n!==flags.v
    const show=n=>n==null?'·':String(n).replace('-','−')
    function record(title,note,code,action,writes=[],reads=[]){
      const active=sp===base
      const tone=(key,v)=>writes.includes(key)?'hot':reads.includes(key)?'ok':v==null?'dim':''
      const heading=round?'第 '+round+' 轮':'上限 '+show(limit)
      let left=text(8,15,block,17,'teal','start',700)+text(352,15,heading,17,'ink','end')
      left+=box(7,34,346,62,'','hot')
      const lines=code.split('\n')
      lines.forEach((line,i)=>{
        left+=text(180,lines.length===1?65:51+i*28,line,18,'accent','middle',700)
      })
      registers.forEach((reg,j)=>{left+=text(48+88*j,118,reg,17)})
      left+=cells(6,135,348,38,registers.map(reg=>show(r[reg])),registers.map(reg=>tone(reg,r[reg])),19)
      const flagText=flags?'第 '+flags.round+' 轮　N = '+flags.n+'　V = '+flags.v+'　LT 为'+(lt()?'真':'假'):'还没有本函数的比较结果'
      left+=box(6,185,348,34,flagText,tone('flags',flags),16)
      left+=text(180,239,action,17,'ink','middle',650)

      let right=box(6,1,142,33,'sp = '+sp,tone('sp',sp),17)
        +text(348,17,'每格 4 字节',16,'muted','end')
      for(const [x,label] of [[38,'地址'],[116,'偏移'],[202,'用途'],[302,'数值']]){
        right+=text(x,55,label,16,'muted')
      }
      const rows=[[12,'循环入口'],[8,'上限'],[4,'出口'],[0,'未用']]
      for(const [i,[offset,role]] of rows.entries()){
        const addr=base+offset,y=73+39*i,value=active?mem[addr]:undefined
        const focus=active?tone(offset,value):'dim'
        right+=text(38,y+16,addr,17,active?'ink':'muted')
        right+=text(116,y+16,active?'+'+offset:'—',17,active?'ink':'muted')
        right+=text(202,y+16,active?role:'—',16,active&&offset?'ink':'muted')
        right+=box(257,y,90,32,show(value),focus,18)
        if(active&&(reads.includes(offset)||writes.includes(offset))){
          const from=reads.includes(offset)
          right+=arrow(from?255:237,y+16,from?237:255,y+16,from?'teal':'accent')
        }
      }
      right+=text(180,240,active?'← 读出　→ 写入　· 尚未写入':round?'本帧已交还，不再访问':'本帧尚未建立',16,'muted')
      steps.push(step(title,note,left,right))
    }

    record('上限从 w0 传入','输入是有符号整数 '+show(limit)+'。入口 sp 假定为 4096。寄存器里的点号表示还没有要追踪的值。试着猜猜，出口会读哪一格？','_last','w0 = '+show(limit),['w0'])
    sp-=16
    record('向低地址留出 16 字节','从 4080 到 4095 划给本次调用。偏移量从新的 sp 起算，接下来的存取会用到偏移 8、12、4 这三格。','sub sp, sp, #16','4096 − 16 = 4080',['sp'])
    mem[sp+8]=r.w0
    record('把上限存到 4088','把 w0 的四个字节写入 sp 加 8 的位置。以后每轮都要从这里取上限。','str w0, [sp, #8]','w0 → 地址 4088',[8],['w0'])
    r.w8=0
    mem[sp+12]=r.w8
    record('给第一轮准备 0','先把 w8 置零，再把它存到 4092。手写 IR 的 φ 从入口选到的就是 0。','mov w8, #0\nstr w8, [sp, #12]','0 → w8 → 地址 4092',['w8',12])
    record('跳到循环头','b 是无条件跳转。入口和以后的回边都到 LBB0_1，下一条会读同一个槽。','b LBB0_1','入口 → 循环头')

    do{
      round++
      block='循环  LBB0_1'
      r.w8=mem[sp+12]
      r.w10=mem[sp+8]
      record('取回本轮的 i 和上限','先从 4092 读出 '+r.w8+' 放进 w8，再从 4088 读出 '+show(r.w10)+' 放进 w10。'+(round===1?'这轮读的是入口留下的 0。':'这是上轮留给回边的数和原来的上限。'),'ldr w8, [sp, #12]\nldr w10, [sp, #8]','i = '+r.w8+'　上限 = '+show(r.w10),['w8','w10'],[12,8])
      r.w9=r.w8+1
      record('试算 next = '+r.w9,'w9 取得下一步候选数。先别改 w8，万一这轮要退出，还得用它交出旧 i。','add w9, w8, #1',r.w8+' + 1 = '+r.w9,['w9'],['w8'])
      const rhs=r.w10,difference=r.w9-rhs
      r.w10=difference|0
      flags={round,n:Number(r.w10<0),v:Number(r.w10!==difference)}
      record('减法写回 w10，同时留下标志','N 表示差的符号位，V 表示有符号溢出。这里没有溢出。N 和 V 不同才表示小于。w10 已换成差，上限还留在 4088。','subs w10, w9, w10',r.w9+' − '+(rhs<0?'('+show(rhs)+')':rhs)+' = '+show(r.w10),['w10','flags'],['w9'])
      mem[sp+12]=r.w9
      record('先给回边留下 '+r.w9,'条件跳转还没执行。把 next 存到 4092 不会弄丢旧 i，它仍在 w8。str 也不会改变比较标志。','str w9, [sp, #12]','w9 → 地址 4092',[12],['w9'])
      mem[sp+4]=r.w8
      record('再给出口留下 '+r.w8,'把 w8 的旧 i 存到 4084。两种去向都准备好了。现在只看 N 和 V，猜一猜接下来会读 4092 还是 4084。','str w8, [sp, #4]','w8 → 地址 4084',[4],['w8'])
      record(lt()?'小于成立，回到循环头':'小于不成立，顺序往下走',lt()?'b.lt 读到 N 与 V 不同，跳回 LBB0_1。下一轮会取 4092 里的 '+r.w9+'，这轮留给出口的数用不上。':'b.lt 读到 N 与 V 相同，不跳回去。它后面还有一条无条件跳转。','b.lt LBB0_1',r.w9+' < '+show(limit)+' 为'+(lt()?'真':'假'),[],['flags'])
    }while(lt())

    record('转到出口','现在执行 b，目标 LBB0_2 对应手写 IR 的 exit。返回语句需要本轮的 i，不能把 next 交出去。','b LBB0_2','循环 → 出口')
    block='出口  LBB0_2'
    r.w0=mem[sp+4]
    record('从 4084 读出 '+r.w0,'w0 从盛放上限改为盛放返回值。若错读偏移 12，就会交出 '+mem[sp+12]+'，比正确值多 1。','ldr w0, [sp, #4]','地址 4084 → w0',['w0'],[4])
    sp+=16
    record('交还 16 字节','sp 回到入口位置。先取数再交还栈帧，w0 中的结果不受影响。图中隐去旧槽，不表示内存被清零。','add sp, sp, #16','4080 + 16 = 4096',['sp'])
    record('返回 '+r.w0+'，sp 恢复到 '+sp,'ret 按返回地址回到调用者。'+round+' 轮比较后，调用者从 w0 取得 '+r.w0+'。'+(limit<=1?'第一轮就没有走回边。':'最后一轮 next 等于上限，小于条件不成立。'),'ret','w0 = '+r.w0+'　sp = '+sp,[],['w0','sp'])
    return {label:'上限 '+show(limit),steps}
  }
  window.lessonDemo({
    title:'跟着一次 arm64 编译走完 last',
    intro:'按 Apple Clang 17.0.0 在 arm64 macOS 上用 -O0 编译 last.ll 的一次输出手算。入口 sp 假设为 4096。粗框标本步指令和写入，箭头标栈槽的读写方向。',
    cases:[3,1,4].map(run),
    custom:{prompt:'输入 −9 到 9 的整数作为上限。',initial:'-2',run:value=>{
      const s=value.trim().replace('−','-')
      if(!/^-?[0-9]$/.test(s))throw Error('请输入 −9 到 9 之间的整数。')
      return run(Number(s))
    }}
  })
})()
