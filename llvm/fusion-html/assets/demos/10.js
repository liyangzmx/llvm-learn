// Recursive descent over single-digit tokens. The call stack is live, not reconstructed from the AST.
(() => {
  const {step,box,text,path,cells}=window.demoArt
  function parse(source){
    source=source.replace(/\s/g,'').replaceAll('−','-')
    if(!/^[0-9()*-]{1,7}$/.test(source)||source.replace(/\D/g,'').length>4)
      throw Error('请用一位数字、减号、星号和括号，最多 7 个字符、4 个数字。')
    const tokens=[...source,'$'],stack=[],forest=[],steps=[]
    const digits=Math.max(source.replace(/\D/g,'').length,1)
    let pos=0,leaves=0
    function show(title,note,last,failed=false){
      const frames=stack.slice(-5)
      let left=text(180,16,'看下一项，$ 表示输入结束',16,'muted')+cells(4,40,352,40,tokens,pos)
      left+=text(180,100,stack.length>5?'仅看最内五层 · 栈顶在下':'当前调用 · 栈顶在下',16,'teal')
      frames.forEach(([name,start],i)=>{
        left+=box(16,120+i*27,328,24,'parse'+name+'　从第 '+(start+1)+' 格开始',i===frames.length-1?'hot':'',16)
      })
      if(!stack.length)left+=box(32,148,296,44,failed?'停止分析':'调用已全部返回','ok')
      let right=text(180,16,forest.length?'已构造的子树':'等第一个数字成为叶子',18,'teal')
      function render(n,depth){
        const y=60+depth*52
        for(const c of n.children){
          const x=n.x+Math.sign(c.x-n.x)*8
          right+=path('M'+x+' '+(y+16)+'v10H'+c.x+'V'+(y+36))
          render(c,depth+1)
        }
        right+=box(n.x-20,y-16,40,32,n.tag,n===last?'hot':'ok',19)
      }
      for(const root of forest)render(root,0)
      if(!forest.length)right+=box(28,76,304,44,'E → T，再处理减法')+box(28,132,304,44,'T → F，再处理乘法')+box(28,188,304,44,'F → 数字 或 ( E )')
      else right+=text(180,244,failed?'停在第 '+(pos+1)+' 格':'各棵树的值　'+forest.map(n=>n.value).join('，'),16,failed?'accent':'muted')
      steps.push(step(title,note,left,right))
    }
    const invalid={}
    function fail(reason){show('第 '+(pos+1)+' 格无法继续',reason,null,true);throw invalid}
    function read(kind){
      stack.push([kind,pos])
      show('调用 parse'+kind,'把本次起点记在栈里。'+({E:'先读一项 T，减法留在本层。',T:'先读一个因子 F，乘法留在本层。',F:'这里需要一位数字或左括号。'})[kind])
      if(kind==='F'){
        if(tokens[pos]==='('){
          pos++;read('E')
          if(tokens[pos]!==')')fail('内层表达式已经返回。读左括号的那层必须看到右括号，现在看到的是 '+tokens[pos]+'。')
          pos++;show('配对的括号读完','外层 F 取走右括号，里面建好的子树作为一个整体交回。',forest.at(-1))
        }else{
          const c=tokens[pos]
          if(!/^[0-9]$/.test(c))fail('不能把 '+c+' 当成因子。操作符后还需要一个数或括号表达式。')
          const leaf={tag:c,value:+c,children:[],x:digits===1?180:40+280*leaves++/(digits-1)}
          forest.push(leaf);pos++
          show('取走 '+c+'，新建叶子','输入游标前进一格。这个数字现在有了自己的节点。',leaf)
        }
      }else{
        const child=kind==='E'?'T':'F',op=kind==='E'?'-':'*'
        read(child)
        while(tokens[pos]===op){
          pos++;show('取走 '+op+'，等待右边','已有的子树留在左边。调用 parse'+child+' 读取右操作数。')
          read(child)
          const [a,b]=forest.splice(-2),value=op==='-'?a.value-b.value:a.value*b.value
          const root={tag:op,children:[a,b],value,x:(a.x+b.x)/2}
          forest.push(root)
          show('合成 '+a.value+' '+op+' '+b.value+' = '+value,'把刚完成的两棵树接在运算符下面。再遇到同级运算时，这棵新树就是左操作数。',root)
        }
      }
      stack.pop()
      show('parse'+kind+' 返回','当前没有取走 '+tokens[pos]+'。'+(stack.length?'下一步由 parse'+stack.at(-1)[0]+' 检查它。':'最外层还要核对是否到达 $。'),forest.at(-1))
    }
    try{
      read('E')
      if(tokens[pos]!=='$')fail('最外层只认出了前缀。还有多余的 '+tokens[pos]+'，不能报告整串成功。')
      show('整串通过，结果为 '+forest[0].value,'所有调用已经返回，游标正好停在结束标记。沿根往下看，先算的是位置更深的运算。',forest[0])
    }catch(e){if(e!==invalid)throw e}
    return {label:source,steps}
  }
  window.lessonDemo({title:'跟着递归调用长出语法树',intro:'盯住右括号。内层 parseE 返回时，谁来取走它？试着删掉一个括号，再看调用栈停在哪一层。',
    cases:['(9-5)*2','9-5*2','9-5-2','(9-5'].map(parse),
    custom:{prompt:'用一位数字、减号、星号和括号写表达式，限 7 个字符。也可以故意写错。',initial:'9-(5-2)',run:parse}})
})()
