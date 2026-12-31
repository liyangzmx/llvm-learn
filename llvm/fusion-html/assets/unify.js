// Each complete type has one leaf (I or a variable) wrapped in zero or more
// pointer constructors. Hence replacing that leaf once is a full substitution.
;(()=>{
  const lab=document.querySelector('#unify'),get=s=>lab.querySelector(s)
  const cases={
    read:[['α','P(β)'],['β','I']],
    cycle:[['α','P(β)'],['β','α']],
    peel:[['P(α)','P(I)'],['α','P(β)']],
    chain:[['α','P(β)'],['γ','P(α)'],['β','I']],
    free:[['α','β'],['β','α']]
  }
  const input=get('select'),undo=get('[data-trial=prev]'),hint=get('[data-trial=hint]')
  const note=get('.practice-note'),task=get('.practice-task')
  const equations=get('.unify-equations'),known=get('.unify-known')
  const eq=pair=>pair.join(' = '),variable=t=>/^[αβγ]$/.test(t)
  const history=[]
  let state
  function inspect([x,y]){
    if(x===y)return ['drop','两边完全相同，不需要新记录。']
    if(!variable(x)&&variable(y))[x,y]=[y,x]
    if(variable(x)){
      if(y.includes(x))return ['occurs',x+' 位于 '+y+' 内部。任何有限树再包一层或多层 P 都会变大。']
      return ['bind','把 '+x+' 换成 '+y+'，旧记录和待办区都要更新。',x,y]
    }
    if(x.startsWith('P(')&&y.startsWith('P('))return ['peel','两边都有一层 P，再比较里面的类型。']
    return ['clash','整数和指针的外层不同，给里面的变量填什么都无效。']
  }
  function tell(message,kind=''){
    note.dataset.state=kind
    note.textContent=message
  }
  function render(){
    const {todo,bindings,index,stop}=state
    const done=stop||!todo.length
    equations.replaceChildren()
    todo.forEach((pair,i)=>{
      const b=document.createElement('button')
      b.type='button'
      b.textContent=eq(pair)
      b.disabled=!!stop
      b.setAttribute('aria-pressed',String(i===index))
      b.onclick=()=>{
        state.index=i
        for(const other of equations.children)other.setAttribute('aria-pressed',String(other===b))
        task.textContent='怎样处理 '+eq(pair)+'？'
        tell('只对选中的这一条执行一步。')
      }
      equations.append(b)
    })
    if(!todo.length)equations.textContent='全部划完'
    known.replaceChildren()
    for(const [x,y] of bindings){
      const row=document.createElement('div')
      row.textContent=x+' ↦ '+y
      known.append(row)
    }
    if(!bindings.length)known.textContent='尚无记录'
    get('.practice-choices').hidden=!!done
    undo.disabled=!history.length
    hint.disabled=!!done
    if(stop){
      task.textContent=eq(todo[index])+' 没有有限解'
      tell(stop,'reject')
    }else if(done){
      const normal=t=>bindings.reduce((s,[x,y])=>s.replace(x,y),t)
      const original=cases[input.value]
      const values=original.map(([x,y])=>normal(x)+' = '+normal(y))
      task.textContent='代回原式，逐条成立。'
      tell(values.join('，')+'。'+(input.value==='free'?'留下的变量仍可任选有限类型。':'试着换个次序再解一次。'),'ok')
    }else{
      task.textContent='怎样处理 '+eq(todo[index])+'？'
      tell(state.message)
    }
  }
  function act(rule){
    const {index,todo,bindings}=state
    const [expected,why,x,y]=inspect(todo[index])
    if(rule!==expected){
      const message={
        drop:'先比较两边的完整写法。它们还不完全相同。',
        peel:'得先在左右两边各找到一层 P。',
        bind:'找一侧单独的变量。若两边相同或另一侧内部还含它，就不能登记。',
        occurs:'要有变量出现在另一侧更大的类型内部，才会无限展开。',
        clash:'先排除可代换的变量。只有两边具体的外层构造不同，才算冲突。'
      }
      tell(message[rule],'wrong')
      return
    }
    history.push(state)
    if(rule==='occurs'||rule==='clash'){
      state={...state,stop:why}
    }else{
      let rest=todo.filter((_,i)=>i!==index),next=bindings
      if(rule==='peel')rest.unshift(todo[index].map(t=>t.slice(2,-1)))
      if(rule==='bind'){
        const replace=t=>t.replace(x,y)
        rest=rest.map(pair=>pair.map(replace))
        next=[...bindings.map(([v,t])=>[v,replace(t)]),[x,y]]
      }
      state={todo:rest,bindings:next,index:0,message:why}
    }
    render()
  }
  function init(){
    history.length=0
    const todo=cases[input.value]
    get('.unify-original').textContent='原式　'+todo.map(eq).join('，')
    state={todo,index:0,bindings:[],message:'可以先做第二条。每一步都留意另一栏有没有跟着改变。'}
    render()
  }
  for(const button of lab.querySelectorAll('[data-rule]'))button.onclick=()=>act(button.dataset.rule)
  undo.onclick=()=>{if(history.length){state=history.pop();render()}}
  hint.onclick=()=>tell(inspect(state.todo[state.index])[1])
  get('[data-trial=reset]').onclick=init
  input.onchange=init
  init()
  lab.hidden=false
})()
