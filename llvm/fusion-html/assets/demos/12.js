(() => {
  'use strict'
  const {step,box,text,cells,path}=window.demoArt
  const symbol=op=>op==='*'?'×':'−'
  const token=s=>s==='*'||s==='-'?symbol(s):s
  // Both analyses use the same intentionally ambiguous grammar. Each E points to its own tree.
  function trace(src,early){
    const stream=[...src,'$'],stack=[],frames=[]
    let cursor=0
    function record(action,detail,conflict=false,fresh=null,accepted=false){
      let svg=text(180,12,(early?'甲 · 先归约':'乙 · 先移进')+'　'+action,18,conflict?'accent':'teal')
      const symbols=stack.map(t=>typeof t==='string'?token(t):'E('+t.value+')')
      svg+=text(32,48,'栈',17)+text(32,88,'未读',17)
      svg+=symbols.length?cells(64,32,288,32,symbols,conflict?symbols.map(()=>'hot'):symbols.length-1,16):
        box(64,32,288,32,'空','dim',16)
      svg+=cells(64,72,288,32,stream.slice(cursor).map(token),0,17)
      if(conflict)svg+=text(180,136,early?'栈顶三格可以合成 E':'也能取走下一枚 '+symbol(src[3]),17,'accent')
      if(!stack.length)svg+=text(180,176,'E → E − E | E × E | v',20,'muted')
      // Keep leaves aligned to their original positions, even when the stack shrinks.
      function draw(n){
        const {x,y,left,right,value,op}=n
        let diagram=''
        if(left){
          for(const child of [left,right]){
            const turn=x+(child===left?-12:12)
            diagram+=path('M'+turn+' '+(y+14)+' V'+(y+24)+' H'+child.x+' V'+(child.y-14))
              +draw(child)
          }
        }
        const tone=n===fresh?'hot':accepted?'ok':''
        if(!op)return box(x-36,y-14,72,28,value,tone,16)
        const ink=n===fresh?'accent':accepted?'teal':'ink'
        return diagram+box(x-44,y-14,88,28,'',tone)
          +text(x-26,y,symbol(op),17,ink)+path('M'+(x-8)+' '+(y-10)+' v20',ink,1)
          +text(x+18,y,value,16,ink)
      }
      for(const t of stack)if(typeof t!=='string')svg+=draw(t)
      frames.push({svg,action,detail})
    }
    function shift(){
      const c=stream[cursor++]
      stack.push(c)
      record('移进 '+token(c),'取走 '+token(c))
    }
    function leaf(){
      const v=stack.pop()
      const node={x:60+60*(cursor-1),y:236,value:Number(v),expr:v}
      stack.push(node)
      record('数字归约为 E','把 '+v+' 变成叶子',false,node)
    }
    function combine(){
      const right=stack.pop(),op=stack.pop(),left=stack.pop()
      const value=op==='*'?left.value*right.value:left.value-right.value
      const node={left,right,op,x:(left.x+right.x)/2,y:Math.min(left.y,right.y)-52,
        value,expr:'('+left.expr+symbol(op)+right.expr+')'}
      stack.push(node)
      const operand=v=>v<0?'('+v+')':String(v)
      record('归约 '+symbol(op),operand(left.value)+' '+symbol(op)+' '+operand(right.value)+' = '+value,false,node)
    }
    record('准备','')
    shift();leaf();shift();shift();leaf()
    record('发生冲突','',true)
    if(early)combine()
    shift();shift();leaf()
    if(!early)combine()
    combine()
    const root=stack[0]
    record('接受　'+root.value,root.expr.slice(1,-1)+' = '+root.value,false,null,true)
    return frames
  }
  function run(src){
    const a=trace(src,true),b=trace(src,false),label=[...src].map(token).join('')
    const preferShift=src[1]==='-'&&src[3]==='*'
    const rule=src[1]===src[3]?'两项运算同级，按左结合先归约，选甲。':
      preferShift?'乘法优先，第二个运算符是乘号，应先移进，选乙。':'乘法优先，栈里的乘法应先归约，选甲。'
    const captions=[
      ['同一条输入，试两种处理办法','这里另用一个二义文法，v 代表一位数字。两份栈都在右端操作。$ 标记输入结束，不参与运算。'],
      ['移进第一个数字','只把一枚词法单元从输入送到栈顶，还没有把它变成表达式。'],
      ['用 E → v 归约','栈中 E 后的括号记录当前值。树的第一片叶子出现了，右边的输入没有减少。'],
      ['移进第一个运算符','还缺一个右操作数，此时不能计算。'],
      ['移进第二个数字','先把它压栈，看看下一枚运算符。'],
      ['第二片叶子到位','此时栈上是 E、运算符、E。两片叶子可以合并，但还不知道该不该立刻合。'],
      ['分歧点就在这里','下一枚是 '+symbol(src[3])+'。甲准备归约栈顶三格，乙打算继续移进。只看这里的二义文法，两种动作都有依据。'],
      ['甲先归约，乙先移进','甲算出 '+a[7].detail+'，输入不动。树里竖线左侧是运算符，右侧是结果。乙'+b[7].detail+'，两片叶子仍然分开。'],
      ['两边各取一个符号','对照栈顶。甲刚读入第二个运算符，乙已经读到最后一个数字。'],
      ['看看谁先遇到结束标记','甲取走最后一位数字。乙先把这位数字归约成 E。看到 $ 也要继续检查栈。'],
      ['观察最先合成的子树','甲把最后一位变成叶子。乙先合并右边两片叶子，算出 '+b[10].detail+'。'],
      ['最后一次归约','甲算 '+a[11].detail+'。乙算 '+b[11].detail+'。弹栈时先拿到右操作数，做减法时仍按原顺序。'],
      ['两棵树都能被文法接受','甲 '+a[12].detail+'，乙 '+b[12].detail+'。按 C 的规则，'+rule]
    ]
    return {label,steps:captions.map(([title,note],i)=>step(title,note,a[i].svg,b[i].svg))}
  }
  window.lessonDemo({
    title:'同一个栈，先移进还是先归约',
    intro:'让两台分析器同时读一个式子。到第二个运算符时分开走，观察哪两片叶子先变成一棵子树。',
    cases:['9-5*2','9-5-2','9*5-2','2*3*4'].map(run),
    custom:{
      prompt:'用三个一位数字和两个运算符写式子，只用减号或乘号',initial:'8-3*4',
      run:s=>{
        const src=s.replaceAll(' ','').replaceAll('×','*').replaceAll('−','-')
        if(!/^[0-9][-*][0-9][-*][0-9]$/.test(src))throw Error('请仿照 8-3*4 输入，不加括号。')
        return run(src)
      }
    }
  })
})()
