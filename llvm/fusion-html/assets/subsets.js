// A set is represented by its members in stable order. '' is the empty set.
// A missing DFA transition stays undefined until its closure has been checked.
;(()=>{
  const lab=document.querySelector('#subsets')
  const get=s=>lab.querySelector(s),all=s=>Array.from(lab.querySelectorAll(s))
  const choices=all('[data-pick-node]'),note=get('.subset-note'),task=get('.subset-task')
  const [reset,prev,help,next]=all('[data-step]')
  const format=s=>s?'{'+[...s].join(',')+'}':'∅'
  const names={'uv':'P','wz':'R','':'X','uvwz':'T'}
  let frames,rows,step,read,current
  function construct(){
    const epsilon=['uv','vu','wz'],letter=['vw']
    if(get('[name=back]').checked)letter.push('zu')
    if(get('[name=stay]').checked)letter.push('ww')
    for(const e of all('[data-edge]')){
      e.style.display=[...epsilon,...letter].includes(e.dataset.edge)?'':'none'
    }
    function reach(seed,close){
      const found=new Set(close?seed:''),queue=[...seed],edges=[]
      for(const q of queue){
        for(const edge of close?epsilon:letter){
          const [from,to]=edge
          if(from!==q)continue
          edges.push(edge)
          if(found.has(to))continue
          found.add(to)
          if(close)queue.push(to)
        }
      }
      return {answer:[...found].sort().join(''),edges}
    }
    rows=[]
    frames=[]
    const transitions=new Map()
    function ask(source,close,origin){
      const prompt=close?'求 '+format(source)+' 的 ε 闭包':'从 '+names[origin]+' = '+format(source)+' 读一次 a'
      const {answer,edges}=reach(source,close)
      frames.push({source,close,origin,prompt,answer,edges,table:rows.map(s=>[s,transitions.get(s)])})
      return answer
    }
    rows.push(ask('u',true))
    // This is a growing worklist. Never enqueue a subset twice.
    for(const row of rows){
      const moved=ask(row,false,row)
      const target=ask(moved,true,row)
      transitions.set(row,target)
      if(!rows.includes(target))rows.push(target)
    }
    frames.push({table:rows.map(s=>[s,transitions.get(s)])})
    step=0
    show()
  }
  function highlight(source,edges=[]){
    for(const g of all('[data-node]'))g.classList.toggle('mark',source.includes(g.dataset.node))
    for(const p of all('path[data-edge]'))p.classList.toggle('mark',edges.includes(p.dataset.edge))
  }
  function run(count){
    read=count
    current=rows[0]
    const table=new Map(frames[step].table)
    for(let i=0;i<read;i++)current=table.get(current)
    task.textContent='已读 '+count+' 个 a，停在 '+names[current]+' 行。'+(current.includes('z')?'接受':'拒绝')+'。'
    note.textContent=(current.includes('z')?'有一条路径到达 z。':'当前集合不含 z。')+'试着继续读，看看下一行。'
    highlight(current)
    for(const tr of all('tbody tr'))tr.classList.toggle('active',tr.dataset.set===current)
    help.disabled=count===0
  }
  function show(){
    const f=frames[step],done=step===frames.length-1
    const body=get('tbody')
    body.replaceChildren()
    for(const [source,target] of f.table){
      const tr=body.insertRow()
      tr.dataset.set=source
      tr.classList.toggle('active',source===f.origin)
      for(const cell of [names[source],format(source),target===undefined?'？':names[target],source.includes('z')?'是':'否']){
        tr.insertCell().textContent=cell
      }
    }
    if(!f.table.length){
      const empty=body.insertRow().insertCell()
      empty.colSpan=4
      empty.textContent='先求出初态，再添第一行。'
    }
    get('.subset-choices').hidden=done
    for(const b of choices)b.setAttribute('aria-pressed','false')
    prev.disabled=step===0
    help.disabled=false
    help.textContent=done?'空串':'提示'
    next.textContent=done?'再读 a':'检查'
    if(done){run(0);return}
    task.textContent='第 '+(step+1)+' 步 · '+f.prompt
    note.textContent=f.close?'起点也能留下。只走虚线，可以不走，也可以走多次。':'只走一条标 a 的实线。先别补空边。没有落点就选 ∅。'
    highlight(f.source)
  }
  const pressed=b=>b.getAttribute('aria-pressed')==='true'
  for(const button of choices)button.onclick=()=>{
    const turnOn=!pressed(button)
    for(const b of choices){
      if(!button.dataset.pickNode||!b.dataset.pickNode)b.setAttribute('aria-pressed','false')
    }
    button.setAttribute('aria-pressed',String(turnOn))
  }
  function tip(f){
    highlight(f.source,f.edges)
    if(!f.source)return '没有可以出发的点，连走零步也找不到一个点。'
    if(!f.edges.length)return f.close?'没有可跟随的虚线，保留原集合。':'检查每个起点，都没有标 a 的出边。'
    return '沿 '+f.edges.map(e=>e[0]+' → '+e[1]).join('、')+' 走。'+(f.close?'还要保留起点。':'只勾选落点。')
  }
  reset.onclick=construct
  prev.onclick=()=>{
    if(step===frames.length-1&&read){run(read-1);return}
    step--
    show()
  }
  help.onclick=()=>{
    if(step===frames.length-1){run(0);return}
    note.textContent=tip(frames[step])
  }
  next.onclick=()=>{
    if(step===frames.length-1){run(read+1);return}
    const f=frames[step],selected=choices.filter(pressed)
    if(!selected.length){note.textContent='先选出所有落点。空集也要明确选 ∅。';return}
    const picked=selected.map(b=>b.dataset.pickNode).join('')
    if(picked!==f.answer){
      const extra=[...picked].find(q=>!f.answer.includes(q))
      note.textContent=(extra?'多选了 '+extra+'。':'还漏了点。')+tip(f)
      return
    }
    step++
    show()
  }
  lab.addEventListener('change',construct)
  construct()
  lab.hidden=false
})()
