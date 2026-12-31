// One translation, two independent executions. The bytecode has a two-slot stack.
(() => {
  'use strict'
  const {step,text,box,cells,arrow}=window.demoArt
  function run(source){
    if(!/^-?\d{1,2}\s*[,，]\s*-?\d{1,2}$/.test(source))throw Error('请输入两次的 x，用逗号分开，每个整数在 −99 到 99 之间。')
    const args=source.split(/[,，]/).map(Number)
    const code=['取 x','压入 2','相加','压入 3','相乘'],steps=[],outputs=[]
    const program=pc=>text(180,17,'(x + 2) × 3',20,'teal')+
      code.map((op,i)=>text(41,62+42*i,i+1,16,'muted')+box(69,45+42*i,258,34,op,i===pc?'hot':i<pc?'ok':'',17)).join('')
    const record=()=>cells(6,207,348,40,args.map((x,i)=>'x='+x+' → '+(outputs[i]??'?')),outputs.map(()=>'ok'),16)
    steps.push(step('翻译一次，留下五条指令','先在纸上分别代入两个 x。虚拟机稍后从第一条开始执行。相加和相乘都取走栈顶两个数，把一个结果压回去。',
      program(-1),text(180,24,'中间程序里没有本次 x 的值',18)+
      box(36,56,288,42,'取数　栈高加 1')+arrow(180,98,180,128)+box(36,128,288,42,'运算　栈高减 1')+record()))
    args.forEach((x,n)=>{
      const stack=[]
      code.forEach((op,pc)=>{
        const before=stack.slice()
        let note
        if(pc===2||pc===4){
          const b=stack.pop(),a=stack.pop(),v=pc===2?a+b:a*b
          stack.push(v)
          note='取出 '+b+' 和 '+a+'，把 '+a+(pc===2?' + ':' × ')+b+' 的结果 '+v+' 放回栈底。'
        }else{
          const v=pc===0?x:pc===1?2:3
          stack.push(v)
          note=pc===0?(n?'换一份输入，重新从空栈开始，仍用同一份指令。':'现在才读本次输入。')+'取到 x='+x+'。':'把指令自带的常量 '+v+' 压到已有的数上面。'
        }
        if(pc===4){
          outputs.push(stack[0])
          note+=' 直接代入原式也得到 '+((x+2)*3)+'。'
        }
        function view(left,items,caption){
          return text(left+61,74,caption,16,'muted')+[0,1].map(j=>
            box(left,144-j*46,122,42,items[j]??'空',items[j]===undefined?'dim':left>180&&j===items.length-1?'hot':'',19)).join('')
        }
        steps.push(step('第 '+(n+1)+' 次 · '+op+(pc===4?'，返回 '+stack[0]:''),note,program(pc),
          text(180,25,'栈顶在上　当前输入 x = '+x,18,'teal')+view(8,before,'执行前')+arrow(138,137,221,137)+view(230,stack,'执行后')+record()))
      })
    })
    return {label:args.join('，'),steps}
  }
  window.lessonDemo({title:'翻译一次，虚拟机跑两次',intro:'输入两个 x，依次计算 (x+2)×3。对照每一步前后的栈，看看哪些数来自指令，哪些来自本次输入。',
    cases:['3,5','-2,-3','0,0'].map(run),custom:{prompt:'输入两次的 x，以逗号分开。每个整数为 −99 到 99。',initial:'4,-6',run}})
})()
