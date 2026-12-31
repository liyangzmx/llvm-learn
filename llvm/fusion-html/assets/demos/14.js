(() => {
  'use strict'
  const {box,cells,text,arrow,step}=window.demoArt
  function run(input){
    if(!/^[v()*-]{0,7}\$$/.test(input))throw Error('用 v ( ) * - 写出至多七个符号，最后附上 $。')
    const first='v(', follow='-)$', steps=[]
    let p=0
    function emit(title,note,action,pop=false){
      let left=text(180,20,'从减号后开始，栈顶在左')
      left+=cells(17,46,326,43,[pop?'已弹出':'T','R','…'],0)
      left+=text(180,119,'未分析的输入',17)
      left+=cells(17,150,326,42,[...input],Array.from(input,(_,j)=>j<p?'dim':j===p?'hot':''))
      left+=text(180,225,'已跳过 '+p+' 个符号',17)
      let right=text(180,20,'只问能否在此处恢复')
      right+=box(26,46,308,42,'开始 T　　 v　(',first.includes(input[p])?'hot':'')
      right+=box(26,104,308,42,'跟在 T 后　 -　)　$',follow.includes(input[p])?'hot':'')
      right+=arrow(180,151,180,176)+box(17,181,326,50,action,'hot',17)
      steps.push(step(title,note,left,right))
    }
    emit('栈中还欠一项 T','只处理减号后的这一项。看当前符号属于哪一行，先不要移动输入指针。','检查 '+input[0])
    while(input[p]==='*'){
      emit('跳过第 '+(p+1)+' 个符号','乘号既不能起头，也不是交回外层的边界。记录错误，保留栈顶 T，只让输入前进一格。','跳过 *，仍等 T')
      p++
    }
    const c=input[p], restart=first.includes(c)
    emit('在 '+c+' 前停下',restart?'发现一个能开始 T 的符号。当前符号仍在输入中，让正常的预测表处理。':'遇到外层可能用到的符号。记下一项缺失的错误，不能把这个符号也扔掉。',restart?'可以重试':'需要补缺失项')
    emit(restart?'保留 T，从 '+c+' 重试':'弹出 T，保留 '+c,
      '跳过 '+p+' 个符号。'+(restart?'恢复点只说明可以继续分析，后面还可能有错。':'弹栈是错误恢复动作，文法仍不允许 T 产生空串。'),
      restart?'查 T 行，读头不变':'给外层留下 '+c,!restart)
    return {label:input,steps}
  }
  window.lessonDemo({title:'乘号可以跳，右括号呢？',intro:'假设已经读完 v-，也可能还在括号里。试着控制 T 行的恢复动作，观察输入和栈顶谁先动。$ 是输入结束。',
    cases:['*v$',')$','**-$'].map(run),custom:{prompt:'写减号后的内容，可用 v ( ) * -，最多七个符号，以 $ 结束。只演示本次恢复。',initial:'**(v)$',run}})
})()
