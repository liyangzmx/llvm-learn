(() => {
  'use strict'
  const {step, text, box, path, arrow, cells} = window.demoArt
  // Each occurrence keeps its own byte position, even on a hit in the DAG.
  const positions = [1, 3, 2, 7, 9, 8, 5]
  const operands = {2:[0,1], 5:[3,4], 6:[2,5]}
  const places = [[48,216], [136,216], [92,144], [224,216], [312,216], [268,144], [180,72]]
  function edge([x,y], [u,v], side, input, active) {
    const start = x + side * 16, end = u + input * 16, mid = (y + v) / 2
    const ink = active ? 'accent' : 'muted'
    return path(`M${start} ${y+20} V${mid} H${end}`, ink)
      + arrow(end, mid, end, v-20, ink)
  }
  function run(src) {
    const steps = [], nodes = [], ids = [], keys = new Map()
    // Lay out distinct leaves left to right, keeping the shared b between its two parents.
    const leaves = [...new Set(src.match(/[a-z]/g))]
    const shared = src.slice(1,4) === src.slice(7,10)
    for (const [i,pos] of positions.entries()) {
      const op = src[pos], args = (operands[i] || []).map(j => ids[j])
      const key = args.length ? op + '(' + args.join(',') + ')' : op
      const hit = keys.has(key)
      if (!hit) {
        const place = !args.length ? [(leaves.indexOf(op)+.5)*352/leaves.length+4,216]
          : shared && op === '+' ? [180,144] : places[i]
        keys.set(key, nodes.length)
        nodes.push({op,args,place})
      }
      const id = keys.get(key)
      ids.push(id)
      let left = cells(4,4,352,32,[...src],pos)
      let right = text(180,20,`DAG  ·  已存 ${nodes.length} 种结构`,18,'teal')
      for (const [parent,children] of Object.entries(operands)) {
        children.forEach((j,k) => {
          left += edge(places[parent], places[j], k ? 1 : -1, 0, +parent === i)
        })
      }
      for (const [n,node] of nodes.entries()) {
        node.args.forEach((j,k) => {
          const side = k ? 1 : -1
          const input = node.args[0] === node.args[1] ? side
            : n !== ids[6] && nodes[j].op === 'b' && leaves.length === 3 ? -side : 0
          right += edge(node.place, nodes[j].place, side, input, n === id)
        })
      }
      for (const [j,[x,y]] of places.entries()) {
        const tone = i === j ? 'hot' : j < i ? 'ok' : 'dim'
        left += box(x-36,y-20,72,40,'t'+(j+1)+'  '+src[positions[j]],tone)
      }
      for (const [j,{op,place:[x,y]}] of nodes.entries()) {
        right += box(x-36,y-20,72,40,'#'+(j+1)+'  '+op,id === j ? 'hot' : 'ok')
      }
      const from = args.length ? op+'('+args.map(j=>'#'+(j+1)).join(', ')+')' : '名字 '+op
      const title = `t${i+1} · ${from}，${hit ? '沿用' : '新建'} #${id+1}`
      const note = i === 6
        ? `7 个出现位置对应 ${nodes.length} 种结构。` + (shared
          ? '乘法两条边都指向 #3。要改第二个加号，仍能按 t6 找到偏移 8。'
          : '两边加法至少有一个孩子不同。即使运算符相同，乘法也要接到两份加法上。')
        : `从 0 数，当前字符在偏移 ${pos}。` + (hit
          ? `和 t${ids.indexOf(id)+1} 的键完全相同，保留这次出现，不再另建结构。`
          : args.length ? '按左右次序查孩子的结构号。没有相同的键，连上两条边。'
            : '假定每个名字只对应一条声明。这个名字第一次出现，先登记叶子。')
      steps.push(step(title,note,left,right))
    }
    return {label:src,steps}
  }
  window.lessonDemo({
    title:'七次出现能合成几个节点？',
    intro:'沿 t1 到 t7 先走孩子再走父节点。看源码里的两个加号能否指向同一个结构号。只比较有序结构，暂不交换左右操作数。',
    cases:['(a+b)*(a+b)','(a+b)*(b+c)','(a+b)*(c+d)'].map(run)
  })
})()
