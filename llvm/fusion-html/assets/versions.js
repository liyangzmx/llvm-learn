// Copy selected nodes in postorder. Always look up names by following the two roots.
;(()=>{
  const lab=document.getElementById('versions'),get=s=>lab.querySelector(s)
  const select=get('select'),note=get('.practice-note'),undo=get('[data-trial=prev]')
  const keys=['a','z','m'],old={},updated={a:'A₁',z:'Z₁',m:'M₁'}
  old.a=Object.freeze({id:2,name:'a',decl:'A₀'})
  old.z=Object.freeze({id:3,name:'z',decl:'Z'})
  old.m=Object.freeze({id:1,name:'m',decl:'M',left:old.a,right:old.z})
  const selected=new Set(),history=[]
  let target,query,root,copies
  function build(){
    copies={}
    let next=4
    for(const k of keys){
      if(!selected.has(k))continue
      const card={...old[k],id:next++}
      if(k===target)card.decl=updated[k]
      if(k==='m'){
        card.left=copies.a||old.a
        card.right=copies.z||old.z
      }
      copies[k]=card
    }
    // A copied leaf is unreachable until the root is copied too.
    root=copies.m||old.m
  }
  function lookup(start,k){
    let t=start
    const path=[t.id]
    while(k!==t.name){
      t=k<t.name?t.left:t.right
      path.push(t.id)
    }
    return {card:t,path:path.join(' → ')}
  }
  function tell(text,state=''){
    note.dataset.state=state
    note.textContent=text
  }
  function paint(){
    for(const k of keys){
      const card=get('[data-card='+k+']'),copy=copies[k]
      card.setAttribute('aria-pressed',String(!!copy))
      card.querySelector('b').textContent=k+' → '+(copy||old[k]).decl
      card.querySelector('span').textContent='卡 '+old[k].id+(copy?' → '+copy.id:' 共用')
      const button=get('[data-lookup='+k+']'),row=button.closest('tr')
      const a=lookup(old.m,k).card,b=lookup(root,k).card
      row.cells[1].textContent=a.decl+' · '+a.id
      row.cells[2].textContent=b.decl+' · '+b.id
      row.cells[2].classList.toggle('changed',a!==b)
      row.classList.toggle('here',k===query)
      button.setAttribute('aria-pressed',String(k===query))
    }
    const route=get('.versions-route')
    route.replaceChildren()
    for(const [prefix,t] of [['旧',old.m],['新',root]]){
      const label=document.createElement('span')
      label.textContent=prefix+'查 '+query+'　'+lookup(t,query).path
      route.append(label)
    }
    get('.versions-count strong').textContent='新做 '+selected.size+' 张'
    undo.disabled=!history.length
  }
  function apply(){
    query=target
    build()
    paint()
    if(!selected.size)tell('新表暂时沿用旧根。把 '+target+' 的声明换成 '+updated[target]+'，同时保住旧表的 '+old[target].decl+'。')
    else if(!copies.m)tell('新卡已经做出来，新表仍从旧根出发。点“查 '+target+'”看它走到了哪里。')
    else tell('新根是卡 '+root.id+'。新卡从 4 起，先给选中的孩子编号，再给根编号。点名字查看路线。')
  }
  function flip(k){
    if(selected.has(k))selected.delete(k)
    else selected.add(k)
    apply()
  }
  function init(){
    target=select.value
    history.length=0
    selected.clear()
    apply()
  }
  function excess(){
    return keys.find(k=>k!==target&&k!=='m'&&selected.has(k))
  }
  function check(){
    query=target
    paint()
    const prev=lookup(old.m,target).card,now=lookup(root,target).card
    if(!copies[target]){
      tell('卡 '+prev.id+' 还在共用。新表查 '+target+' 仍得到 '+prev.decl+'，需要一张记录 '+updated[target]+' 的新卡。','error')
      return
    }
    if(now===prev){
      tell('新卡 '+copies[target].id+' 还没接上。旧根 1 只通向原来的卡 '+prev.id+'。另做根卡 m，才能改它的孩子。','error')
      return
    }
    const spare=excess()
    if(spare){
      tell('绑定都对了，但 '+spare+' 没有改变。取消它的复制，共用卡 '+old[spare].id+' 就能少做一张。','error')
      return
    }
    const kept=keys.filter(k=>!selected.has(k)).map(k=>old[k].id).join('、')
    tell('只需 '+selected.size+' 张新卡。旧表查 '+target+' 得 '+prev.decl+'，新表得 '+now.decl+'。两表共用卡 '+kept+'。','ok')
  }
  function trace(k){
    query=k
    paint()
    const a=lookup(old.m,k).card,b=lookup(root,k).card
    if(copies[k]&&a===b)tell('两条路线仍然通向卡 '+a.id+'。卡 '+copies[k].id+' 还不在新根能到达的地方。')
    else if(a===b)tell('两条路线都到卡 '+a.id+'，共用声明 '+a.decl+'。')
    else if(a.decl===b.decl)tell('卡号不同，声明仍是 '+a.decl+'。'+(k==='m'?'看看两张根卡分别指向哪些孩子。':'这个叶子可以共用。'))
    else tell('同一个名字 '+k+' 在旧表找到 '+a.decl+'，在新表找到 '+b.decl+'。')
  }
  for(const k of keys){
    get('[data-card='+k+']').onclick=()=>{history.push(k);flip(k)}
    get('[data-lookup='+k+']').onclick=()=>trace(k)
  }
  get('[data-trial=check]').onclick=check
  get('[data-trial=hint]').onclick=()=>{
    if(!copies[target])tell('先找保存 '+old[target].decl+' 的卡。原卡要留给旧表，哪个名字需要换成 '+updated[target]+'？')
    else if(!copies.m)tell('顺着旧表从 m 查到 '+target+'。要改变孩子编号，根 m 也要复制。')
    else if(excess())tell('从 m 找 '+target+' 时经过了 '+excess()+' 吗？不在路径上的叶子可以共用。')
    else tell('比较两个版本，只有 '+target+' 的声明应当改变。点“核对两表”检查新卡数。')
  }
  undo.onclick=()=>{if(history.length)flip(history.pop())}
  select.onchange=init
  get('[data-trial=reset]').onclick=init
  init()
  lab.hidden=false
})()
