// A small precedence parser. The display uses in-order leaf intervals, even for unequal branches.
(() => {
  const {step,text,cells,path,box}=window.demoArt
  function build(expr){
    let pos=0,leaves=0
    const order=[]
    function node(op,children=[]){
      const n={op,children,x:children.length?children.reduce((t,c)=>t+c.x,0)/children.length:leaves++,
        empty:op==='ε'||op==='*'||(op==='|'?children.some(c=>c.empty):op==='·'&&children.every(c=>c.empty)),end:pos}
      order.push(n)
      return n
    }
    function atom(){
      const c=expr[pos++]
      if(c==='('){
        const n=union()
        if(expr[pos++]!==')')throw Error('这个左括号还没有对应的右括号。')
        n.end=pos
        return n
      }
      if(!['a','b','ε'].includes(c))throw Error('这里需要 a、b、ε 或左括号。')
      return node(c)
    }
    function product(){
      let p
      do{
        let n=atom()
        if(expr[pos]==='*'){pos++;n=node('*',[n])}
        p=p?node('·',[p,n]):n
      }while(['a','b','ε','('].includes(expr[pos]))
      return p
    }
    function union(){
      let n=product()
      while(expr[pos]==='|'){pos++;n=node('|',[n,product()])}
      return n
    }
    if(!expr||expr.length>10)throw Error('请输入 1 至 10 个字符。')
    const root=union()
    if(pos!==expr.length)throw Error('有多余的括号或运算符，请检查。')
    function place(n,d){
      if(d>3||leaves>4)throw Error('小画布支持最多 4 个叶子、4 层。请把子式拆开试。')
      n.cx=leaves===1?180:36+n.x*288/(leaves-1);n.cy=64+d*56
      n.children.forEach(c=>place(c,d+1))
    }
    place(root,0)
    const steps=[step('先认出运算符的作用范围','括号先分组。星号只修饰前一个原子，连接比选择结合得紧。',text(180,48,'待分析的正则式',18,'muted')+cells(4,100,352,48,[...expr],-1,20)+text(180,200,'先看括号把哪一段圈在一起',18,'teal'),
      text(180,28,'同一层里，谁先结合？',18,'teal')+['1　*　重复前一项','2　·　相邻的两项连接','3　|　从两支中选择'].map((v,i)=>box(24,64+i*60,312,44,v)).join(''))]
    let tree=''
    for(const n of order){
      const why={'*':'允许重复零次，因此总能产生空串。','·':'两侧都能产生空串，连接起来才可空。','|':'只要有一支可空，整个选择就可空。','ε':'空串不含字符，自己就能匹配空串。'}[n.op]||'必须实际消耗一个字符，不能匹配空串。'
      const what=({'*':'重复','·':'连接','|':'选择'})[n.op]||'叶子 '+n.op
      for(const c of n.children){
        const x=n.cx+Math.sign(c.cx-n.cx)*8
        tree+=path('M'+x+' '+(n.cy+16)+'v12H'+c.cx+'V'+(c.cy-16))
      }
      const tile=tone=>box(n.cx-20,n.cy-16,40,32,n.op,tone,20)
      let right=text(180,20,'到此读完的前缀',16,'muted')+cells(4,44,352,36,[...expr],Array.from(expr,(_,i)=>i<n.end?'ok':'dim'),17)
      right+=text(180,116,what,22,'teal')
      n.children.forEach((c,i)=>{right+=text(180,150+i*32,'子树 '+c.op+'  '+(c.empty?'可空':'不可空'),17)})
      right+=box(40,208,280,40,(n===root?'整棵树':'当前子树')+(n.empty?'可空':'不可空'),'hot')
      steps.push(step('建立'+what,why+(n===root?' 现在沿根节点向下读，检查括号改变了谁的范围。':''),text(180,20,expr,20)+tree+tile('hot'),right))
      tree+=tile('ok')
    }
    return {label:expr,steps}
  }
  window.lessonDemo({title:'把正则式搭成树，再判断可空性',intro:'比较 a|b* 和 (a|b)* 的树根。再把 b 换成空串，观察可空性怎样从叶子传到根。',
    cases:['a|b*','(a|b)*','a(ε|b)','(a|b)*a'].map(build),
    custom:{prompt:'用 a、b、ε、|、* 和括号写小正则式，连接时直接相邻。',initial:'a*b|ε',run:build}})
})()
