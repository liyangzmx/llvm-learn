(() => {
  'use strict'
  const {step,text,box,path,arrow} = window.demoArt
  // I and the two unknowns are leaves. A constructor is a name followed by its children.
  const ptr = t => ['P',t], pair = (a,b) => ['Pair',a,b]
  const head = t => Array.isArray(t) ? t[0] : t
  const children = t => Array.isArray(t) ? t.slice(1) : []
  const variable = t => t === 'α' || t === 'β'
  const show = t => Array.isArray(t) ? t[0]+'('+children(t).map(show).join(',')+')' : t
  const occurs = (v,t) => t === v || children(t).some(child=>occurs(v,child))
  function tree(t,x,y,hot) {
    const parts = children(t)
    let svg = ''
    parts.forEach((child,i)=>{
      const side = parts.length === 1 ? 0 : i ? 1 : -1
      const to = x + side*40
      svg += path(`M${x+side*16} ${y+16} V${y+28} H${to}`)
        + arrow(to,y+28,to,y+40) + tree(child,to,y+56,hot)
    })
    const tone = variable(t) && t === hot ? 'hot' : variable(t) ? 'dim' : 'ok'
    return svg + box(x-32,y-16,64,32,head(t),tone)
  }

  function run(label,lhs,rhs) {
    const steps = [], pending = [[lhs,rhs]], env = new Map()
    // Stored bindings and pending equations are normalised on each successful bind.
    function apply(t) {
      if (!Array.isArray(t)) return env.get(t) ?? t
      return [head(t), ...children(t).map(apply)]
    }
    function record(a,b,title,note,status,hot) {
      const left = text(180,20,'当前等式',18,'muted') + tree(a,84,64,hot)
        + text(180,64,'=',24) + tree(b,276,64,hot)
        + box(12,208,336,40,status,'hot')
      let right = text(180,20,'排队中的等式',18,'muted')
      if (!pending.length) right += box(12,44,336,64,'没有其他等式','dim')
      pending.forEach(([l,r],i)=>{
        right += box(12,40+i*40,336,36,show(l)+' = '+show(r))
      })
      right += text(180,144,'已登记的替换',18,'muted')
      for (const [i,v] of ['α','β'].entries()) {
        const y = 168+i*44
        right += box(12,y,72,36,v,hot === v ? 'hot' : '') + arrow(84,y+18,116,y+18)
          + box(116,y,232,36,env.has(v) ? show(env.get(v)) : '待定',
            !env.has(v) ? 'dim' : hot === v ? 'hot' : 'ok')
      }
      steps.push(step(title,note,left,right))
    }
    while (pending.length) {
      let [a,b] = pending.shift()
      if (!variable(a) && variable(b)) [a,b] = [b,a]
      const eq = show(a)+' = '+show(b)
      record(a,b,'取出 '+eq,'先看两棵树的根。虚线框里的类型还没确定。只要有一个约束无法满足，整组就无解。','比较根节点')
      if (show(a) === show(b)) {
        record(a,b,'划掉恒等式','两棵树已完全相同，不用登记新替换。即便两边都是同一个未知量，也不构成循环。','等式成立')
      } else if (variable(a)) {
        if (occurs(a,b)) {
          record(a,b,'合一失败 · 出现检查',`${show(b)} 内又有 ${a}。若把 ${a} 填进去，指针层数会不断增加，无法构成有限的类型树。`,`${a} 出现在自己的候选类型中`,a)
          return {label,steps}
        }
        env.set(a,b)
        for (const [key,t] of env) env.set(key,apply(t))
        for (const q of pending) {q[0] = apply(q[0]); q[1] = apply(q[1])}
        record(a,b,'登记 '+a+' ↦ '+show(b),`右边没有 ${a}，可以安全替换。把待办等式和已登记的类型里的 ${a} 都换成 ${show(b)}。`,'旧记录也一起更新',a)
      } else if (head(a) !== head(b)) {
        record(a,b,'合一失败 · 构造冲突','P 表示指针，I 表示整数。无论如何替换内部的未知量，都不能改变这两个根节点。','P 和 I 不相容')
        return {label,steps}
      } else {
        pending.unshift(...children(a).map((t,i)=>[t,children(b)[i]]))
        record(a,b,'拆开 '+head(a),head(a) === 'Pair'
          ? '两边都是有序二元组。第一项对第一项，第二项对第二项，分别排队检查。'
          : '两边都是指针，所指类型必须相同。各去掉一层 P，把里面的等式放回队首。','同名构造，按位置拆分')
      }
    }
    const answer = apply(lhs)
    record(answer,apply(rhs),'合一成功 · 两棵树相同',`把替换代回最初的等式，左右两边都得到 ${show(answer)}。这一步能检查有没有漏改旧记录。`,'所有等式都已满足')
    return {label,steps}
  }
  const source = pair('α',ptr('β'))
  window.lessonDemo({
    title:'拆开两棵类型树，能让它们相同吗？',
    intro:'在第 18 章的简化类型系统中，Pair 把两项按顺序装在一起，P 表示指针，I 表示整数。看 α、β 怎样一步步确定，再区分两种失败。',
    cases:[
      run('逐层拆开',source,pair(ptr('I'),ptr('I'))),
      run('回填旧记录',pair('α','β'),pair(ptr('β'),'I')),
      run('构造冲突',source,pair(ptr('I'),'I')),
      run('间接循环',pair('α','β'),pair(ptr('β'),'α'))
    ]
  })
})()
