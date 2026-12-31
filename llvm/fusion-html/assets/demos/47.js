(() => {
  'use strict'
  const {step,text,box,cells,arrow}=window.demoArt
  function run(n){
    const steps=[],entry=4096,base=entry-32,target=base+16,raw=4*n
    const size=Math.ceil(raw/16)*16,low=base-size
    const array=Array.from({length:n},(_,i)=>100+i)
    function record(k,title,note,action){
      const fixed=k>=1&&k<8,dynamic=k>=4&&k<7
      const sp=dynamic?low:fixed?base:entry,fp=fixed?base:4128
      const probe=k===5?sp+16:k===6?fp+16:null
      let stack=text(8,16,'高地址',16,'muted','start')+text(344,16,'每行 16 字节',16,'muted','end')
      for(let row=0;row<5;row++){
        const y=38+row*40,addr=entry-16*(row+1),inside=addr>=sp
        const hit=probe!==null&&probe===addr
        const msg=!inside?(k>=7&&addr>=low?'已释放':'未占用'):row===0?(k>=2?'槽中存 7　·　偏移 16':'固定区的上半行'):
          row===1?'保存旧 FP 和 LR':''
        stack+=text(8,y+16,addr,17,hit?'accent':'ink','start',650)
        if(!inside||row<2){
          stack+=box(70,y,224,32,msg,hit?'hot':inside?'ok':'dim',16)
        }else{
          const data=Array.from({length:4},(_,j)=>array[(addr-low)/4+j]??'补')
          stack+=cells(70,y,224,32,data,data.map((v,i)=>hit&&!i?'hot':v==='补'?'dim':''),16)
        }
        if(sp===addr)stack+=arrow(340,y+16,296,y+16,'accent')
      }
      stack+=text(180,244,'↓ 低地址　　左箭头标出当前 SP',15,'muted')
      let regs=text(180,16,'序言、定位与尾声',18,'teal','middle',680)
      regs+=cells(8,40,344,42,['SP  '+sp,'FP  '+fp],k===1||k===8?['hot','hot']:dynamic||k===7?0:-1)
      regs+=box(8,98,344,42,action,'hot',17)
      const spOffset=target-sp
      regs+=text(180,170,fixed?'固定槽地址 '+target:'固定槽当前不属于本次调用',18)
      regs+=box(8,194,344,46,fixed?'FP + 16   =   SP + '+spOffset:'调用者的 SP = '+entry,fixed?'ok':'dim',18)
      steps.push(step(title,note,stack,regs))
    }
    record(0,'进入函数','这是教学栈帧，向低地址生长。入口 SP 为 4096，调用者的 FP 为 4128。先猜一猜，数组越大，哪个基址会改变？','数组长度 n = '+n)
    record(1,'序言先建固定区','减去 32 字节，在低半行保存旧 FP 与返回地址 LR，再让 FP 记住当前 SP。每行左侧是这 16 字节中的最低地址。','4096 − 32 = 4064')
    record(2,'在固定槽写入 7','现在 SP 和 FP 都是 4064。把 7 写到偏移 16 的四字节槽，地址为 4080。下一步只移动 SP。','[FP + 16] ← 7')
    record(3,'为数组向上取整',n+' 个整数占 '+raw+' 字节。按 16 字节对齐，需留 '+size+' 字节，额外补 '+(size-raw)+' 字节。','向上取整　'+raw+' → '+size)
    record(4,'把 SP 降到 '+low,'从新 SP 起按地址递增填入 100 到 '+array.at(-1)+'。最低一行先填，每行从左到右。原来存 7 的槽一直没有移动。','4064 − '+size+' = '+low)
    record(5,'试着沿用旧偏移','SP 加 16 现在指向 '+(low+16)+'。'+(n>=5?'这是数组下标 4，读出 '+array[4]+'，访问没越界，却拿错了对象。':'它正落到保存旧 FP 的区域，已经偏离原来的槽。'),'SP + 16 = '+(low+16))
    record(6,'用固定的 FP 找回 7','从 FP 仍然只走 16 字节。若坚持用当前 SP，偏移应改成 '+target+' − '+low+' = '+(target-low)+'。','FP + 16 = '+target)
    record(7,'先撤掉动态区','把 SP 恢复为 FP，整块动态数组连同对齐填充一起释放。固定区仍有效，保存槽此刻还可以读取。','SP ← FP = 4064')
    record(8,'再交还固定区','先取回旧 FP 和 LR，再把 SP 加回 32。现在 FP 与 SP 均恢复成入门时的数，可以用 LR 返回。','SP = 4096　FP = 4128')
    return {label:n+' 个整数',steps}
  }
  window.lessonDemo({title:'SP 变了，原来那一格还在吗',intro:'在固定帧下方再分配一个数组。对比 8 项和 9 项，跟踪栈指针 SP、帧指针 FP 以及存着 7 的槽。',
    cases:[9,8,5,4].map(run),
    custom:{prompt:'临时数组中有几个整数？输入 1～12。',initial:'6',run:s=>{
      if(!/^(?:[1-9]|1[0-2])$/.test(s))throw Error('数组大小必须是 1～12 的整数。')
      return run(+s)
    }}})
})()
