window.paperLab('slr',[
  ['输入',[['v-v*v','v−v*v'],['v-v-v','v−v−v'],['v','v'],['v-','v−']]]
],({strip,row,cells,quiz,end},word)=>{
  const action=[{v:'s3'},{'-':'s4',$:'acc'},{'-':'r2','*':'s5',$:'r2'},{'-':'r4','*':'r4',$:'r4'},
    {v:'s3'},{v:'s7'},{'-':'r1','*':'s5',$:'r1'},{'-':'r3','*':'r3',$:'r3'}]
  const go=[{E:1,T:2},{},{},{},{T:6}]
  const rules=[null,['E','E-T'],['E','T'],['T','T*v'],['T','v']]
  const states=[0],symbols=[],input=word+'$'
  let p=0
  const board=()=>strip('栈底在左','未读 '+input.slice(p))+
    row('状态栈',states.join(' '))+row('符号栈',symbols.join(' ')||'空')
  for(;;){
    const top=states.at(-1),a=input[p],act=action[top][a]||'error'
    const choices=[['shift','移进'],['reduce','归约'],['acc','接受'],['error','报错']]
    const table=cells(['v','-','*','$'].map(c=>[c,action[top][c]||'—']),['v','-','*','$'].indexOf(a))
    const kind=act[0]==='s'?'shift':act[0]==='r'?'reduce':act
    quiz(board()+row('查状态 '+top,'输入 '+a)+table,'这一格要求哪类动作？',kind,choices,
      '当前格为 '+(act==='error'?'空':act)+'。','s 表示移进，r 表示归约，acc 接受。横线表示本格没有动作。')
    if(kind==='shift'){
      states.push(Number(act[1]));symbols.push(input[p++])
    }else if(kind==='reduce'){
      const [lhs,rhs]=rules[act[1]]
      quiz(board()+row('使用 '+act,lhs+' → '+rhs),'先从状态栈弹出几个状态？',rhs.length,[0,1,2,3],
        '弹出后按露出的旧状态和左部 '+lhs+' 查转移。归约时不吃输入。','右部有几个文法符号就弹几个。栈底初始状态要留下。')
      states.splice(-rhs.length);symbols.splice(-rhs.length)
      const old=states.at(-1),dest=go[old][lhs]
      quiz(board()+row('要压入 '+lhs,'从状态 '+old+' 出发')+strip('0 遇 E 去 1，遇 T 去 2','4 遇 T 去 6'),
        '接着压入哪个状态？',dest,[0,1,2,6],
        '上一步弹出之后才查 GOTO。','不要拿已经被弹掉的那个状态去查表。')
      states.push(dest);symbols.push(lhs)
    }else{
      end(board(),kind==='acc'?'接受 '+word+'。':'在状态 '+top+' 发现缺项。',
        kind==='acc'?'最后只剩开始符号和结束标记。':'减号后要读到 v。文件已经结束，不能提前归约。')
      break
    }
  }
})
