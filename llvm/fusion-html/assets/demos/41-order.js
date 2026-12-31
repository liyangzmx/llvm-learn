(() => {
  'use strict'
  const {step,text,box,arrow,cells}=window.demoArt
  function parse(s){
    const stack=[],nodes=[]
    let leaves=0
    if(!/^[0-9+*-]{3,9}$/.test(s))throw Error('请写 2～5 个单个数字和运算符 +、- 或 *，例如 823+-。')
    for(const token of s){
      const p={token,op:token==='*'?'×':token==='-'?'−':token}
      if(/[0-9]/.test(token)){
        p.leftmost=p.rightmost=leaves++
        p.need=p.fixed=1
      }else{
        p.b=stack.pop()
        p.a=stack.pop()
        if(!p.a)throw Error('每个运算符前要备好两个结果。请把 8−2 写成 82-。')
        p.leftmost=p.a.leftmost
        p.rightmost=p.b.rightmost
        p.l=Math.max(p.a.need,1+p.b.need)
        p.r=Math.max(p.b.need,1+p.a.need)
        p.need=Math.min(p.l,p.r)
        p.fixed=Math.max(p.a.fixed,1+p.b.fixed)
      }
      nodes.push(p)
      stack.push(p)
    }
    if(stack.length!==1)throw Error('最后应只剩一个结果。请检查是否少写了运算符。')
    function place(p,level){
      p.x=180+36*(p.leftmost+p.rightmost-leaves+1)
      p.y=22+47*level
      if(p.a){place(p.a,level+1);place(p.b,level+1)}
    }
    place(stack[0],0)
    return {nodes,root:stack[0]}
  }
  function run(s){
    const {root,nodes}=parse(s),steps=[],regs=[null,null,null]
    let peak=0
    function record(title,note,active,operation){
      const links=nodes.filter(t=>t.a).map(p=>[p.a,p.b].map(child=>{
        const dx=child.x-p.x,dy=child.y-p.y
        const h=Math.max(Math.abs(dx)/29,dy/17)
        return arrow(child.x-dx/h,child.y-dy/h,p.x+dx/h,p.y+dy/h,p===active?'accent':'muted')
      }).join('')).join('')
      const left=links+nodes.map(p=>box(p.x-29,p.y-17,58,34,p.op+' | '+(p.ready?p.need:'?'),
        p===active?'hot':regs.includes(p)?'ok':p.done?'dim':'',17)).join('')
        +text(180,240,'格内左侧是算式符号，右侧是所需只数',15,'muted')
      const labeling=!operation
      const right=labeling?
        text(180,18,'为每棵子树标出最少用量',17)
          +cells(14,48,332,38,['左边用量','右边用量'],['dim','dim'],16)
          +cells(14,94,332,38,active?[active.a.need,active.b.need]:['·','·'],['ok','ok'])
          +box(14,149,332,38,active?'先左　max('+active.a.need+', 1 + '+active.b.need+') = '+active.l:'一片叶子单独需要一只',active&&active.l<=active.r?'hot':'',17)
          +box(14,199,332,38,active?'先右　max('+active.b.need+', 1 + '+active.a.need+') = '+active.r:'先算好的结果要留一只',active&&active.r<active.l?'hot':'',17):
        text(180,17,'每次装入或计算之后',17)
          +cells(12,44,336,32,['R0','R1','R2'],['dim','dim','dim'],16)
          +cells(12,86,336,43,regs.map(p=>p?.value??'空'),regs.map(p=>!p?'dim':p===active?'hot':'ok'),18)
          +box(12,146,336,37,operation,'hot',17)
          +text(180,206,'当前占 '+regs.filter(Boolean).length+' 只　已见峰值 '+peak+' 只',17)
          +text(180,237,'若每层都先算左边，峰值 '+root.fixed+' 只',16,'muted')
      steps.push(step(title,note,left,right))
    }
    for(const p of nodes)if(!p.a)p.ready=true
    record('每个数字单独装入一只寄存器','每个数字代表需要装入的独立数据。这里不做常量折叠，不复用相同数字，不重算，也不临时写入内存。运算读完后可以覆盖一只输入。')
    for(const p of nodes)if(p.a){
      p.ready=true
      record('给 '+p.op+' 标上 '+p.need,'先算出的那一边占一只等待。第二边的需求要加一，再与第一边的需求取较大值。'+
        (p.l===p.r?'两种顺序相同，约定先左。':p.l<p.r?'先左的峰值较低。':'先右的峰值较低。'),p)
    }
    function emit(p){
      let action,explain
      if(!p.a){
        p.reg=regs.indexOf(null)
        p.value=Number(p.token)
        action='R'+p.reg+' ← '+p.token
        explain='装入这片叶子，已经在等待的值仍要保留。空格表示允许覆盖，里面的位不必真的清零。'
      }else{
        const {a,b}=p
        if(p.l<=p.r){emit(a);emit(b)}else{emit(b);emit(a)}
        p.value=p.token==='+'?a.value+b.value:p.token==='-'?a.value-b.value:a.value*b.value
        p.reg=a.reg
        regs[b.reg]=null
        action='R'+p.reg+' ← R'+a.reg+' '+p.op+' R'+b.reg
        explain='用左边的 '+a.value+' 和右边的 '+b.value+' 算出 '+p.value+'。结果覆盖左输入，右输入不再需要。'+(p.token==='-'?'先算哪边都必须用左边减右边。':'')
      }
      regs[p.reg]=p
      p.done=true
      peak=Math.max(peak,regs.filter(Boolean).length)
      record(action,explain,p,action)
    }
    emit(root)
    record('结果 '+root.value+'，峰值 '+peak+' 只','实际峰值与根的标号相符。'+(peak<root.fixed?'与每层都先左相比，少占 '+(root.fixed-peak)+' 只。':'这次每层都先左也能达到最小峰值。')+
      '这里假设每个中间结果只交给一处父结点。若有共享，还需检查其他读者。',root,'R'+root.reg+' = '+root.value)
    return {label:s,steps}
  }
  window.lessonDemo({
    title:'给算式排顺序，逐步装满寄存器',intro:'用后缀式画树。82- 表示 8 减 2，823+- 表示 8 减去 2 与 3 的和。先标出用量，再核对每步留下了哪些数。',
    cases:[run('823+13+*-'),run('82-3-'),run('82-53-*')],
    custom:{prompt:'用 2～5 个单个数字写后缀式。运算符 +、-、* 放在两个操作数之后，可以留空格。',initial:'8 2 3 + -',run:value=>
      run(value.replace(/\s/g,'').replace(/−/g,'-').replace(/×/g,'*'))}
  })
})()
