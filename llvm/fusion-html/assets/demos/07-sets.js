(() => {
  const {step,text,cells,box}=window.demoArt
  const set=s=>s.length?'{'+s.join(',')+'}':'∅'
  function build(word){
    const epsilon=word==='ε 环'
    if(!epsilon&&!/^[ab]{1,3}$/.test(word))throw Error('请输入 1 至 3 个字母，只能用 a 和 b。')
    // Row entries are moves on a, b and ε. The final row is accepting.
    const graph=epsilon?[[[],[],[1]],[[2],[],[0]],[[],[],[3]],[[],[],[]]]:
      Array.from({length:word.length+1},(_,i)=>['a','b','ε'].map(c=>[
        ...(!i&&c!=='ε'?[0]:[]),...(word[i]===c?[i+1]:[])]))
    function closure(seed){
      const seen=new Set(seed)
      for(const q of seen)for(const p of graph[q][2])seen.add(p)
      return [...seen].sort()
    }
    const name=i=>String.fromCharCode(65+i)
    const queue=[closure([0])],table=[['','']],steps=[]
    function frame(title,note,from=-1,c=-1,move='',target=-1){
      let left=text(180,16,epsilon?'ε 环 · 接受单字母 a':'NFA · 末尾为 '+word,20,'teal')
      left+=cells(4,40,352,32,['状态','a','b','ε'],c+1>0?c+1:-1,16)
      graph.forEach((row,i)=>{
        const active=queue[from]?.includes(i)
        left+=cells(4,80+40*i,352,32,[(i===graph.length-1?'★ ':'')+i,...row.map(set)],
          [active?'ok':'',...row.map((_,j)=>active&&j===c?'hot':'')],16)
      })
      let right=text(180,16,'DFA · 含终态的集合标 ★',18,'teal')
      const h=queue.length>5?22:32
      queue.forEach((s,i)=>{
        const y=40+i*(h+2)
        right+=box(4,y,196,h,(s.includes(graph.length-1)?'★ ':'')+name(i)+'  '+set(s),target===i?'hot':i===from?'ok':'',16)
        right+=cells(208,y,148,h,table[i].map((v,j)=>'ab'[j]+'→'+(v||'·')),from===i?c:-1,16)
      })
      right+=text(180,240,move||'从 {0} 沿 ε 边出发',16,'muted')
      steps.push(step(title,note,left,right))
    }
    frame('初态 A = '+set(queue[0]),'先收下 0，再沿空边走到不能增加成员。每个集合只登记一次。')
    for(let i=0;i<queue.length;i++)for(let c=0;c<2;c++){
      const moved=[...new Set(queue[i].flatMap(q=>graph[q][c]))].sort()
      const closed=closure(moved)
      let j=queue.findIndex(q=>set(q)===set(closed))
      const fresh=j<0
      if(fresh){j=queue.push(closed)-1;table.push(['',''])}
      table[i][c]=name(j)
      frame(name(i)+' 读 '+ 'ab'[c]+' → '+name(j),'从 '+set(queue[i])+' 的每个点只走一次字符边，再做 ε 闭包。'+
        (fresh?'出现新集合，把 '+name(j)+' 排到表尾。':'这个集合已经有名字，直接复用 '+name(j)+'。')+
        (closed.length?'':'没有活跃状态，仍要保留这行死状态。'),i,c,'移动 '+set(moved)+' → 闭包 '+set(closed),j)
    }
    frame('填完 '+queue.length+' 行，停止扩展','每个已发现的集合都有 a、b 两条去路。把整串读完后停在带星行才接受。',-1,-1,'接受行 '+queue.map((s,i)=>s.includes(graph.length-1)?name(i):'').filter(Boolean).join('、'))
    return {label:word,steps}
  }
  window.lessonDemo({title:'子集构造，逐格填出 DFA',intro:'试试 abb、aaa 和带 ε 环的小机器。读同一个字母，有时能去两个地方，有时一个也去不了。',
    cases:['abb','aaa','ε 环'].map(build),custom:{prompt:'指定想识别的后缀，用 a、b 写 1～3 个字母。',initial:'aba',run:build}})
})()
