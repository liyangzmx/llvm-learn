(() => {
  'use strict'
  const {step,text,box,path,arrow} = window.demoArt

  // The drawings specify positions only. Every symbol and edge comes from GOTO.
  // A bent route stores [label x, label y, start, ...corners, end].
  const expression = {
    points:[[32,72],[136,72],[32,224],[136,148],[240,72],[240,224],[332,72],[332,224]],
    bends:{
      '0-2':[40,184,[20,88],[20,208]],
      '0-3':[80,124,[44,88],[44,148],[112,148]],
      '4-3':[192,124,[228,88],[228,148],[160,148]],
      '6-5':[288,144,[332,88],[332,168],[240,168],[240,208]]
    }
  }
  const recursive = {
    points:[[36,136],[36,56],[164,136],[164,224],[320,136]],
    bends:{
      '0-1':[60,96,[36,120],[36,72]],
      '0-3':[100,200,[36,152],[36,224],[140,224]],
      '2-2':[164,48,[148,120],[148,72],[180,72],[180,120]],
      '2-3':[188,180,[164,152],[164,208]]
    }
  }
  const nullable = {
    points:[[36,136],[180,64],[180,136],[180,220],[328,136]],
    bends:{
      '0-1':[104,44,[36,120],[36,64],[156,64]],
      '0-3':[104,196,[36,152],[36,220],[156,220]]
    }
  }

  function run(label,grammar,layout) {
    const steps = [], states = [], seen = new Map(), edges = []
    const rules = [[grammar[0][0]+'′',grammar[0][0]],...grammar]
    const next = ([r,d]) => rules[r][1][d]
    const key = ([r,d]) => r+':'+d
    const signature = items => items.map(key).sort().join('|')
    function line([r,d]) {
      const [head,rhs] = rules[r], row = [...rhs]
      row.splice(d,0,'·')
      return head+' → '+row.join(' ')
    }
    function graph(source,target) {
      if (!states.length) {
        return text(180,16,'增广文法',18,'teal') + rules.map(([head,rhs],i)=>
          box(12,36+40*i,336,36,head+' → '+(rhs || 'ε'))).join('')
      }
      let svg = text(180,12,`${states.length} 个项目集　${edges.length} 条边`,17,'teal')
      const {points,bends} = layout
      for (const edge of edges) {
        const {from,to,sym} = edge
        const [x,y] = points[from], [u,v] = points[to]
        const color = target != null && edge === edges.at(-1) ? 'accent' : 'muted'
        const [lx,ly,...route] = bends[from+'-'+to] || [(x+u)/2,y-24,[x+24,y],[u-24,v]]
        const end = route.pop()
        if (route.length > 1) svg += path('M'+route.map(p=>p.join(' ')).join(' L'),color)
        svg += arrow(...route.at(-1),...end,color) + text(lx,ly,sym,18,color,'middle',700)
      }
      states.forEach((_,j)=>{
        const [x,y] = points[j]
        svg += box(x-24,y-16,48,32,'I'+j,j === target ? 'hot' : j === source ? 'ok' : '')
      })
      return svg
    }
    function record(title,note,headline,items,selected,action,from,to) {
      let left = text(180,16,headline,18,'teal')
      items.forEach((item,j)=>{
        const tone = selected.includes(item) ? 'hot' : next(item) ? '' : 'ok'
        left += box(12,36+36*j,336,32,line(item),tone)
      })
      left += text(180,236,action,17,'accent')
      steps.push(step(title,note,left,graph(from,to)))
    }

    // Expand only the symbol immediately after the dot. Map traversal also
    // visits newly appended items, but a repeated item never enters twice.
    function closure(seed,headline,from) {
      const items = new Map(seed.map(item=>[key(item),item]))
      for (const item of items.values()) {
        const sym = next(item), added = []
        rules.forEach(([head],r)=>{
          if (head !== sym) return
          const start = [r,0]
          if (items.has(key(start))) return
          items.set(key(start),start)
          added.push(start)
        })
        if (added.length) {
          const empty = added.some(i=>!next(i))
          record('闭包补入 '+sym+' 的起始项目',
            `${line(item)} 的圆点后面是 ${sym}。把 ${sym} 的每条规则从头列出，已有的只记一次。`+
            (empty ? '空规则右部没有符号，只写一个点就已经完成。' : '补项目不消耗输入。'),
            headline,[...items.values()],added,'新增 '+added.length+' 个项目',from)
        }
      }
      return [...items.values()]
    }
    const seed = [[0,0]]
    record('先给文法加一个新起点','从第一个项目开始。圆点把已经认出的部分与还在等待的部分分开。先看它右边是什么。',
      '准备 I0',seed,seed,'还没有移动圆点')
    const start = closure(seed,'准备 I0')
    states.push(start)
    seen.set(signature(start),0)
    record('固定初态 I0','再检查每个圆点后面的符号，已经补不出新项目。把完整集合登记为 I0。',
      'I0 的闭包',start,[],'接下来按符号分组',null,0)

    // Newly numbered states join the end of the same queue. First appearance
    // of each symbol in an item set determines the order used in section 13.2.
    for (const [from,items] of states.entries()) {
      const symbols = new Set(items.map(next).filter(Boolean))
      for (const sym of symbols) {
        const outgoing = items.filter(item=>next(item) === sym)
        const moved = outgoing.map(([r,d])=>[r,d+1])
        const name = `GOTO(I${from}, ${sym})`
        record('从 I'+from+' 选出等待 '+sym+' 的项目',
          `只移动圆点紧挨 ${sym} 的 ${outgoing.length} 行。`+
          (outgoing.length > 1 ? '所有命中行一起前进，漏一行就会丢掉一种可能。' : '其余候选不跟着走。'),
          '出发集合 I'+from,items,outgoing,'圆点将越过 '+sym,from)
        const result = closure(moved,name,from)
        const id = signature(result), reuse = seen.has(id)
        if (!reuse) {
          seen.set(id,states.length)
          states.push(result)
        }
        const to = seen.get(id)
        edges.push({from,to,sym})
        const action = reuse ? '复用 I'+to : '新建 I'+to
        record(name+' = I'+to,
          (result.length === moved.length ? '圆点移动后，闭包没有补入新项目。' : '移点和补全闭包都已完成。')+
          (reuse ? `整个集合与 I${to} 相同，直接连过去，不再排队。` : `没见过这个集合。给它编号 I${to}，排在队尾等待检查。`),
          '到达集合 I'+to,result,moved,action,from,to)
      }
    }
    let table = text(180,12,'各状态的全部出边',17,'teal')
    states.forEach((_,i)=>{
      const y = 40+i*28, targets = edges.filter(e=>e.from === i).map(e=>e.sym+'→I'+e.to)
      table += text(28,y,'I'+i,17,'teal') + text(76,y,targets.join('　') || '无',17,targets.length?'ink':'muted','start')
    })
    const reuseCount = edges.length - (states.length-1)
    steps.push(step(`构造完成 · ${states.length} 个项目集，${edges.length} 条边`,
      `每个可达集合的出边都已检查，${reuseCount} 条边指向已登记的集合。`+
      (layout === expression ? 'I2 和 I6 经 * 都到 I5。至于何时归约，还要看下一节的分析表。'
        : layout === recursive ? 'I2 读 a 又回到自身，因此可以处理任意多个连续的 a。'
          : '图中没有 ε 边。空规则的完成项目已经在初态的闭包里。'),
      table,graph()))
    return {label,steps}
  }
  window.lessonDemo({
    title:'从一个圆点建出 LR(0) 项目集规范族',
    intro:'先补闭包，再选符号移动圆点。每次把完整的目标集合与已有状态比较，只有不同的集合才新编号。试着找出第一次复用。',
    cases:[
      run('减法与乘法',[['E','E-T'],['E','T'],['T','T*v'],['T','v']],expression),
      run('递归与自环',[['S','aS'],['S','b']],recursive),
      run('遇到空规则',[['S','Ab'],['A','a'],['A','']],nullable)
    ]
  })
})()
