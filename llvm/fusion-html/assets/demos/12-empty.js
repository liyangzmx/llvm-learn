(() => {
  'use strict'
  const {step,text,cells,box,arrow}=window.demoArt
  function parse(source){
    if(!/^[abcd]{1,6}$/.test(source))throw Error('请输入 1 至 6 个字母 a、b、c 或 d。可以故意写错顺序。')
    const stack=[],steps=[],input=[...source,'$'],rules=['S → a A B b','A → c 或 ε','B → d 或 ε']
    let pos=0,empty=0
    function draw(title,note,rule=-1,change='准备'){
      const left=text(180,19,'输入带　$ 是结束标记',17,'teal')+
        cells(6,44,348,42,input,input.map((_,i)=>i<pos?'ok':i===pos?'hot':'dim'))+
        text(180,120,'已读 '+pos+' 个　下一个是 '+input[pos],17)+
        text(180,166,'栈底在左　栈顶在右',16,'muted')+
        cells(6,193,348,46,[...stack,...Array(4-stack.length).fill('')],stack.map((_,i)=>i===stack.length-1?'hot':'ok'))
      const right=rules.map((r,j)=>box(12,10+j*46,336,39,r,j===rule?'hot':'',17)).join('')+
        arrow(180,142,180,167)+box(8,167,344,40,change,'ok',17)+text(180,233,'栈高 '+stack.length+'　空归约 '+empty+' 次',17,'teal')
      steps.push(step(title,note,left,right))
    }
    function shift(rule){
      const c=input[pos++]
      stack.push(c)
      draw('移进 '+c,'从输入带取走一个终结符，压到栈顶。已读字符数和栈高都加 1。',rule,'输入前进，压入 '+c)
    }
    function reduce(name,rule,n){
      const tail=stack.splice(stack.length-n,n)
      stack.push(name)
      if(!n)empty++
      draw('按 '+name+' → '+(tail.join(' ')||'ε')+' 归约',n?'弹出右部的 '+n+' 个符号，再压入 '+name+'。此步没有移进，下一个输入仍为 '+input[pos]+'。':
        '当前规则允许在这个位置生成空串。弹出零项，直接压入 '+name+'，它占据区间 ['+pos+', '+pos+')。下一字符仍是 '+input[pos]+'。',
        rule,'输入不动，弹 '+n+' 压 1')
    }
    function fail(expected){
      draw('停止，偏移 '+pos+' 遇到 '+input[pos],'此处期望 '+expected+'。没有可用的移进或归约动作，不能随意用空串绕过。',-1,'当前输入不符合文法')
      return {label:source,steps}
    }
    draw('在 a 与 b 之间准备两个位置','A 可以产生 c，也可以为空。B 可以产生 d，也可以为空。预测移进 a 后需要几次空归约，再核对栈高。')
    if(input[pos]!=='a')return fail('a')
    shift(0)
    for(const [name,c,rule] of [['A','c',1],['B','d',2]]){
      if(input[pos]===c){
        shift(rule)
        if(!(rule===1?'db':'b').includes(input[pos]))return fail(rule===1?'d 或 b':'b')
        reduce(name,rule,1)
      }else if((rule===1?'db':'b').includes(input[pos]))reduce(name,rule,0)
      else return fail(rule===1?'c、d 或 b':'d 或 b')
    }
    shift(0)
    if(input[pos]!=='$')return fail('结束标记 $')
    reduce('S',0,4)
    draw('接受，空归约 '+empty+' 次','最终只剩 S，输入也已用尽。总共移进 '+pos+' 次，另有 3 次归约。空归约只改变栈和分析状态。',0,'栈中只剩 S，输入到达 $')
    return {label:source,steps}
  }
  window.lessonDemo({title:'输入没动，栈为什么长高了',intro:'从 ab 到 acdb，逐个补上可选的 c 和 d。每次按“下一步”前，先猜栈高和输入位置会不会一起变化。',
    cases:['ab','acb','acdb','adcb'].map(parse),custom:{prompt:'输入 1 至 6 个字母 a、b、c 或 d，观察成功或停止的位置。',initial:'adb',run:parse}})
})()
