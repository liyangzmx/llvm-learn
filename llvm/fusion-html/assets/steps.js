// Each exercise computes its own trace from the selected input. Replaying
// a prior frame restores the whole drawing, including memory and registers.
window.stepLab=(id,settings,trace,keep=0)=>{
  const lab=document.getElementById(id),find=s=>lab.querySelector(s)
  const options=find('.bench-setup'),panel=find('.bench-picture'),buttons=find('.practice-choices')
  const note=find('.practice-note'),back=find('[data-trial=prev]'),hint=find('[data-trial=hint]')
  const fields=settings.map(([name,items])=>{
    const label=document.createElement('label'),select=document.createElement('select')
    label.textContent=name
    for(const [key,text] of items)select.add(new Option(text,key))
    label.append(select);options.append(label)
    select.onchange=()=>restart(Math.min(index,keep))
    return select
  })
  let frames,index
  function message(state,text){
    note.dataset.state=state
    note.textContent=text
  }
  function show(n,focus=false){
    index=n
    const {board,ask,choices,answer,hint:help,explain}=frames[n]
    const done=n===frames.length-1
    panel.innerHTML=board
    find('.bench-index').textContent=done?'完成':(n+1)+' / '+(frames.length-1)
    find('.practice-task').textContent=ask
    buttons.replaceChildren()
    back.disabled=!n
    hint.disabled=done
    message(done?'ok':'ready',explain)
    if(!done){
      const multi=Array.isArray(answer),selected=new Set()
      for(const [key,text,why] of choices){
        const b=document.createElement('button')
        b.type='button'
        b.dataset.response=key
        b.textContent=text
        if(multi)b.setAttribute('aria-pressed','false')
        b.onclick=()=>{
          if(multi){
            if(selected.has(key))selected.delete(key)
            else selected.add(key)
            b.setAttribute('aria-pressed',String(selected.has(key)))
            message('ready',explain)
            return
          }
          if(key===answer)show(n+1,document.activeElement===b)
          else message('wrong',why||help)
        }
        buttons.append(b)
      }
      if(multi){
        const ok=document.createElement('button')
        ok.type='button'
        ok.dataset.verify=''
        ok.textContent='核对'
        ok.onclick=()=>{
          const extra=choices.find(([k])=>selected.has(k)&&!answer.includes(k))
          if(extra)message('wrong',extra[2]||'请重新检查「'+extra[1]+'」。'+help)
          else if(selected.size<answer.length)message('wrong','还少选了 '+(answer.length-selected.size)+' 项。'+help)
          else show(n+1,document.activeElement===ok)
        }
        buttons.append(ok)
      }
    }
    hint.onclick=()=>message('hint',help)
    if(focus)(buttons.firstElementChild||back).focus({preventScroll:true})
  }
  function restart(start=0){
    frames=trace(...fields.map(f=>f.value))
    show(start)
  }
  back.onclick=()=>show(index-1)
  find('[data-trial=reset]').onclick=()=>restart()
  restart()
  lab.hidden=false
}
