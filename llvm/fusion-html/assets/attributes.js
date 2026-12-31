// An ordered map is both the value store and the learner's topological order.
;(()=>{
  const lab=document.querySelector('#attributes'),get=s=>lab.querySelector(s)
  const input=get('select'),note=get('.practice-note'),task=get('.practice-task')
  const undo=get('[data-trial=prev]'),hint=get('[data-trial=hint]')
  const goal=task.textContent,values=new Map(),buttons={},slots=[]
  const needs={A:'',B:'',C:'',D:'AB',E:'DC',F:'D',G:'FE'}
  const names=Object.keys(needs)
  const missing=k=>[...needs[k]].filter(x=>!values.has(x))
  const ready=()=>names.filter(k=>!values.has(k)&&!missing(k).length)
  const number=v=>String(v).replace('-','−')
  const label=k=>values.has(k)?number(values.get(k)):k
  const negative=v=>v<0?1:0
  let source
  function formula(k){
    if(!needs[k])return '取 '+source[k]
    if(k==='F')return '['+label('D')+' < 0]'
    if(k==='G')return label('F')+' + ['+label('E')+' < 0]'
    return [...needs[k]].map(label).join(' − ')
  }
  function calculate(k){
    const [a,b]=[...needs[k]].map(x=>values.get(x))
    if(!needs[k])return source[k]
    if(k==='F')return negative(a)
    if(k==='G')return a+negative(b)
    return a-b
  }
  function feedback(text,marks=[],error=false){
    for(const k of names){
      if(marks.includes(k))buttons[k].dataset.mark=error?'missing':'ready'
      else buttons[k].removeAttribute('data-mark')
    }
    note.toggleAttribute('data-error',error)
    note.textContent=text
  }
  function render(){
    const done=values.size===names.length,order=Array.from(values.keys())
    get('.attr-count').textContent=values.size+' / '+names.length
    undo.disabled=!values.size
    hint.disabled=done
    task.textContent=done?'最后的差 E = '+label('E')+'，共 '+label('G')+' 次减出负数。':goal
    get('.attr-order div').setAttribute('aria-label',order.length?order.join('，'):'尚未开始')
    names.forEach((k,i)=>{
      const button=buttons[k],solved=values.has(k)
      slots[i].textContent=order[i]||''
      button.setAttribute('aria-disabled',String(solved))
      button.firstElementChild.textContent=k+' = '+(solved?label(k):'?')
      button.lastElementChild.textContent=formula(k)
    })
  }
  function choose(k){
    if(values.has(k))return
    const wait=missing(k)
    if(wait.length){
      feedback(k+' 还缺 '+wait.join('、')+'。先算出'+(wait.length===1?'这项':'这两项')+'，再回来。',wait,true)
      return
    }
    const answer=calculate(k)
    values.set(k,answer)
    render()
    if(k==='G'){
      feedback('G = '+label('F')+' + '+negative(values.get('E'))+' = '+answer+
        '。两次减法分别得到 '+label('D')+' 和 '+label('E')+'。换个算式再比一比。')
    }else if(k==='F'){
      feedback('D 是 '+label('D')+'，'+(answer?'小于':'不小于')+'零。第一次减法的计数 F 为 '+answer+'。')
    }else if(k==='D'||k==='E'){
      feedback(k+' = '+formula(k)+' = '+label(k)+'。'+(k==='D'?'这份差要交给 E 和 F。':'最后的差有了，还要把两次的计数合起来。'))
    }else{
      const next=ready().filter(x=>needs[x].includes(k))
      feedback(k+' 取到 '+answer+'。'+(next.length?next.join('、')+' 所需的输入齐了。':'继续选一项已经能算的属性。'))
    }
  }
  function start(){
    const [A,B,C]=input.value.split('-').map(Number)
    source={A,B,C}
    values.clear()
    render()
    feedback('三个数可任选先后。公式里的字母都换成数后，就能算出这一项。')
  }
  for(const k of names){
    const button=document.createElement('button')
    button.type='button'
    button.dataset.attr=k
    button.append(document.createElement('b'),document.createElement('span'))
    button.onclick=()=>choose(k)
    buttons[k]=button
    get('.attr-picks').append(button)
    const slot=document.createElement('b')
    slots.push(slot)
    get('.attr-order div').append(slot)
  }
  undo.onclick=()=>{
    if(!values.size)return
    const last=Array.from(values.keys()).pop()
    values.delete(last)
    render()
    feedback('已撤回 '+last+'。再找一项输入齐全的属性。')
  }
  hint.onclick=()=>{
    const options=ready()
    feedback('现在可以算 '+options.join('、')+'。'+(options.length>1?'它们之间没有先后要求。':'所需的输入已经齐了。'),options)
  }
  input.onchange=start
  get('[data-trial=reset]').onclick=start
  start()
  lab.hidden=false
})()
