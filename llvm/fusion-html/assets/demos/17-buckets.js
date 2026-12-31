(() => {
  'use strict'
  const {step, text, box, cells} = window.demoArt
  // Keep the bucket assignments used in the chapter. a = 1, b = 2, …, z = 26.
  function hash(name) {
    const first = name.charCodeAt(0)-96, last = name.charCodeAt(name.length-1)-96
    const sum = 3*first + 2*last + 2*name.length
    return {bucket:sum%4, formula:'3 × '+first+' + 2 × '+last+' + 2 × '+name.length+' = '+sum}
  }
  function run(label, name, query) {
    const steps = [], nodes = []
    const old = Array(4).fill(0)
    function insert(table, name, id) {
      const k = hash(name).bucket
      nodes.push({id, name, next:table[k]})
      table[k] = id
    }
    insert(old, 'dog', 3)
    insert(old, 'camel', 2)
    insert(old, 'bat', 1)
    const dest = hash(name), source = hash(query)
    const ref = i => i ? '#'+i : '空'
    let newer, selected = dest, inspecting = name
    function frame(title, note, table, active, result) {
      const k = selected.bucket
      let left = text(180,16,inspecting+' 选桶 '+k,19,'teal') +
        text(180,47,selected.formula,17) + text(180,80,'桶号',16,'muted')
      for (const [j,tab] of [null,old,newer].entries()) {
        const y = 96 + j*51
        const values = j===0 ? [0,1,2,3] : tab ? tab.map(ref) : ['·','·','·','·']
        left += text(29,y+20,['','旧表','新表'][j],17) +
          cells(58,y,292,40,values,!j || tab===table ? k : -1)
      }
      let right = text(46,17,'编号',16,'muted') + text(176,17,'名字',16,'muted') + text(302,17,'后继',16,'muted')
      for (const n of nodes) {
        const y = 36 + 45*(n.id-1), tone = n.id===active ? 'hot' : ''
        right += box(8,y,76,38,ref(n.id),tone) + box(90,y,170,38,n.name,tone) +
          box(266,y,86,38,ref(n.next),tone)
      }
      right += text(180,234,result,17,'teal')
      steps.push(step(title,note,left,right))
    }
    frame('先给 '+name+' 选桶','给字母从 a 到 z 编号 1～26。取首字母编号的三倍、末字母编号的两倍和长度的两倍相加，除以 4 取余数。这个例子得到桶 '+dest.bucket+'。',old,0,'编号也用作节点地址')
    newer = old.slice()
    frame('复制四个链首地址','两个版本都能沿相同的编号查到同一批节点。此时修改一个已有节点，会让两张表都看到变化。',newer,0,'仍只有三个节点')
    insert(newer,name,4)
    frame('把新节点 #4 接在链首','先让 #4 的后继记下旧链首 '+ref(old[dest.bucket])+'，再改新表的桶 '+dest.bucket+'。即便名字相同，旧声明的节点也会保留。',newer,4,'旧链首 '+ref(old[dest.bucket])+'　新链首 #4')
    selected = source
    inspecting = query
    function lookup(table,version) {
      let id = table[source.bucket]
      while (id) {
        const n = nodes.find(n=>n.id===id)
        const hit = n.name===query
        frame(version+'检查 '+ref(id),version+'从桶 '+source.bucket+' 出发。'+n.name+
          (hit?' 与目标同名，停在第一条匹配记录。':' 和 '+query+' 不同名，继续看后继 '+ref(n.next)+'。'),table,id,hit?'命中 '+ref(id):'下一个是 '+ref(n.next))
        if (hit) return ref(id)
        id = n.next
      }
      frame(version+'查不到 '+query,'到达空指针，链上再无其他候选。',table,0,'查找结束')
      return '无'
    }
    const before = lookup(old,'旧表'), after = lookup(newer,'新表')
    const answer = '旧表 '+before+'，新表 '+after
    frame(answer,'查 '+query+' 时，'+(before===after?'两次结果相同。即使所选桶换了链首，后面的旧节点依然可达。':'新版本先碰到 #4。拿回旧表时，查找路径没有经过这个新节点。'),null,0,answer)
    return {label,steps}
  }
  window.lessonDemo({
    title:'插一条声明，再从两个版本查名字',
    intro:'四个桶各存一个链首编号。新表只增加一个节点。试试同名遮蔽、不同名字挤到同一个桶，还能查到旧声明吗？',
    cases:[run('新名字','mouse','mouse'),run('同名遮蔽','dog','dog'),run('共用后继','mouse','camel')],
    custom:{
      prompt:'先写新加入的名字，再写要查的名字。各用 1～8 个小写英文字母，以空格分开。旧表已有 bat、camel、dog。',
      initial:'bat dog',
      run:s=>{
        const m = /^([a-z]{1,8})\s+([a-z]{1,8})$/.exec(s.trim())
        if (!m) throw Error('请输入两个小写名字，例如 mouse camel。')
        return run(s,m[1],m[2])
      }
    }
  })
})()
