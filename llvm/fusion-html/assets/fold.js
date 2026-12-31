// Keep occurrences separate. Only the ordered structural keys are interned.
;(()=>{
  const lab=document.querySelector('#fold'),get=s=>lab.querySelector(s)
  const controls=get('.practice-choices'),task=get('.practice-task'),note=get('.practice-note')
  const prev=get('[data-trial=prev]'),hint=get('[data-trial=hint]')
  const offsets=[1,3,2,7,9,8,5]
  const places=[[45,170],[135,170],[90,100],[225,170],[315,170],[270,100],[180,30]]
  const mark=['a','b','+','a','b','+','*']
  const glyph=c=>c==='*'?'×':c==='-'?'−':c
  const nodes=places.map(([x,y],i)=>{
    const g=document.createElementNS('http://www.w3.org/2000/svg','g')
    g.setAttribute('transform','translate('+x+','+y+')')
    g.innerHTML='<rect x="-38" y="-22" width="76" height="44" rx="6"/><text y="-3">t'+(i+1)+'</text><text y="16"></text>'
    get('.fold-tree').append(g)
    return g
  })
  let step,src,keys,ids,bank
  function init(){
    src='(a+b)*('+get('select').value+')'
    bank=[]
    keys=[]
    ids=[]
    for(const [i,p] of offsets.entries()){
      const op=src[p],j=i===6?2:i-2,k=i-1
      const kind={'+':'Add','-':'Sub','*':'Mul'}[op]
      const key=kind?kind+'('+ids[j]+','+ids[k]+')':'Name('+op+')'
      if(!bank.includes(key))bank.push(key)
      keys.push(key)
      ids.push(bank.indexOf(key)+1)
      mark[i]=glyph(op)
    }
    const strip=get('.fold-source')
    strip.replaceChildren()
    for(const [i,c] of [...src].entries()){
      const cell=document.createElement('span'),index=document.createElement('small')
      index.textContent=i
      cell.append(c,index)
      strip.append(cell)
    }
    show(0)
  }
  function option(text,fn){
    const b=document.createElement('button')
    b.type='button'
    b.textContent=text
    b.onclick=fn
    controls.append(b)
  }
  function show(n){
    step=n
    const pos=step<7?step:5
    const known=new Set(ids.slice(0,step)).size
    const p=offsets[pos]
    const span='['+p+','+(p+1)+')'
    controls.replaceChildren()
    prev.disabled=!step
    hint.disabled=step===8
    Array.from(get('.fold-source').children).forEach((el,i)=>{
      el.classList.toggle('here',step!==7&&i===p)
    })
    nodes.forEach((g,i)=>{
      g.classList.toggle('here',i===pos)
      g.classList.toggle('shared',i!==pos&&i<step&&ids[i]===ids[pos]&&step>=7)
      g.children[1].textContent='t'+(i+1)+' · '+mark[i]
      g.children[2].textContent=i<step?'#'+ids[i]:'？'
    })
    if(step<7){
      const key=keys[step]
      task.textContent=(step+1)+' / 7　t'+(step+1)+' 的键是 '+key
      note.textContent='当前符号在 '+span+'。按键的完整写法比较，先左后右。'
      function choose(id){
        if(id===ids[step]){show(step+1);return}
        note.textContent=id>known?'这个键已经登记过了。找出完全相同的那一项。':
          '你选的 #'+id+' 记录的是 '+bank[id-1]+'，当前要找 '+key+'。'+
          (step===5?'运算符和孩子的次序都算在键里。':'先比名字或运算符，再看孩子编号。')
      }
      bank.slice(0,known).forEach((s,i)=>option('#'+(i+1)+' '+s,()=>choose(i+1)))
      option('新建 #'+(known+1),()=>choose(known+1))
      hint.onclick=()=>{note.textContent=ids[step]>known?'没有相同的键，下一个新号是 #'+(known+1)+'。':'已有 #'+ids[step]+'。复用编号，同时保留 t'+(step+1)+'。'}
    }else if(step===7){
      task.textContent='定位 t6 的运算符 '+mark[pos]+'。该给哪一格画线？'
      note.textContent='共有 '+known+' 个结构号，源树仍有 7 处。请按原文偏移来找。'
      for(const i of [2,5,8])option('['+i+','+(i+1)+')',()=>{
        if(i===p)show(8)
        else note.textContent='这里是 t'+(offsets.indexOf(i)+1)+'。t6 在乘号右边，指的是那一边的运算符。'
      })
      hint.onclick=()=>{note.textContent='t6 位于第二对括号里，找两个字母之间的那一格。'}
    }else{
      task.textContent='t6 对应 '+span+'。7 处出现，'+known+' 个结构号。'
      note.textContent=known===4?'虚框 t3 和粗框 t6 同用 #3。只凭 #3 指不准第二个加号。换一下右边再试。':
        't3 和 t6 各有编号。'+(src[8]==='-'?'运算符变了。':'左右孩子的顺序变了，这里不自动使用交换律。')
    }
  }
  get('select').onchange=init
  prev.onclick=()=>show(step-1)
  get('[data-trial=reset]').onclick=init
  init()
  lab.hidden=false
})()
