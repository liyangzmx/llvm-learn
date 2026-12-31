(() => {
  'use strict'
  const {step,text,box,path,arrow,cells} = window.demoArt
  function run(label, i, write = -1) {
    const steps = [], a = [3,-2,0,5], base = 4096
    const original = {reads:0, sum:3}, candidate = {reads:0, sum:3}
    function record(title,note,phase,source,edit,highlight = -1) {
      function lane(machine,code,proposed) {
        const {reads,sum,v,w} = machine
        let svg = text(8,18,proposed ? '候选 · 复用 v' : '原程序',20,'teal','start',680)
          + text(352,18,`已读 ${reads} 次`,18,'muted','end')
          + box(8,40,344,40,code,'hot',18)
        a.forEach((_,k)=>{
          svg += text(49+87*k,100,`a[${k}]`,16,'muted')
        })
        svg += cells(8,116,344,40,a,highlight,20)
        const reuse = phase === 'w' && proposed
        if (reuse) svg += arrow(104,223,132,223,'accent')
        else if (phase === 'v' || phase === 'w') {
          const x = phase === 'v' ? 56 : 180
          svg += path(`M${49+87*i} 156 V176 H${x}`,'accent') + arrow(x,176,x,196,'accent')
        }
        if (phase === 'sum') svg += arrow(228,223,256,223,'accent')
        for (const [k,[name,val]] of [['v',v],['w',w],['sum',sum]].entries()) {
          const tone = phase === name ? 'hot' : val == null ? 'dim' : 'ok'
          svg += box(8+124*k,196,96,52,`${name} = ${val ?? '·'}`,tone,18)
        }
        return svg
      }
      steps.push(step(title,note,lane(original,source,false),lane(candidate,edit ?? source,true)))
    }
    const start = `i = ${i}，n = ${a.length}`
    record('把两个版本放到同一起点','两边使用相同的初始数组，点号表示尚未取值。v 用于判断正负，w 用于累加。只统计读取数组元素的次数。','',start)
    const valid = i < a.length
    record('先检查下标',valid
      ? `下标 ${i} 指向数组中的一项，两个版本都能继续。`
      : '下标 4 已在四项数组之外。短路条件为假，不能提前读取这个位置。','',`${i} < 4　${valid?'成立':'不成立'}`)
    if (valid) {
      const address = base + 4*i
      record('计算地址，还没有取数',`首址 ${base}，每个 int 占四字节。地址运算得到 ${address}，上方的读取次数仍为 0。`,'',`p = ${base} + 4 × ${i} = ${address}`,null,i)
      for (const lane of [original,candidate]) {lane.v = a[i]; lane.reads++}
      record('用第一次 load 得到 v',`两边都读到 ${a[i]}。这里才发生第一次内存读取。`,'v','v = load p',null,i)
      const take = original.v > 0
      record('正数才进入累加分支',take ? '两项条件都成立。接下来要检查第一次读到的值是否还有效。'
        : '不执行累加，也就不执行第二次读取。删掉那条指令并没有节省这条路径的读取次数。','',`v > 0　${take?'成立':'不成立'}`)
      if (take) {
        if (write >= 0) {
          a[write] = 9
          record('在两次读取之间插入写入',write === i
            ? `把同一位置更新成 9。地址仍为 ${address}，但 v 里保存的 ${original.v} 已经过时。`
            : `改动的是 a[${write}]，与 a[${i}] 占据的四字节互不重叠。旧值 v 仍有效。`,'',`a[${write}] = 9`,null,write)
        }
        original.w = a[i]; original.reads++
        candidate.w = candidate.v
        record('重新读取，还是直接用 v？',`原程序到数组里取出 ${original.w}，候选直接复制 v 得到 ${candidate.w}。`+
          (original.w === candidate.w ? '这两份输入相同。' : '第一次分歧已经出现。'),'w','w = load p','w = v',i)
        original.sum += original.w; candidate.sum += candidate.w
        record('把 w 加入 sum','两边都从 3 开始相加。看最终的返回值是否仍然相同。','sum',`3 + ${original.w} = ${original.sum}`,`3 + ${candidate.w} = ${candidate.sum}`)
      }
    } else {
      record('下标检查挡住了读取','两个版本都跳到出口。即使最终结果相同，只要有人试图读取 a[4]，这种改写也不能通过。','','跳过 v = load p')
      record('累加分支也不会执行','v 和 w 都保持空白。没有读到值和读到整数 0 是两件事。','','跳过 sum += w')
    }
    const difference = original.sum !== candidate.sum
    record(`返回 ${original.sum} 与 ${candidate.sum}`,difference
      ? '省了一次读取，却给出了不同的结果。这一组合法输入足以推翻无条件复用的方案。'
      : original.reads === candidate.reads ? '两边都没有走到第二次读取。要判断改写对不对，还得查看走到累加处的路径。'
        : '此处能省一次读取。两次读的是同一普通元素，且从第一次读到第二次读之间没有改写该元素。','',difference ? '按更新后的值计算' : '到达出口',difference ? '× 旧值使返回值错误' : '到达出口')
    return {label,steps}
  }
  window.lessonDemo({
    title:'省一次 load，两边还会交回同一个数吗？',
    intro:'并排运行原程序和复用旧值的候选。数组是可写的普通 int 数组。前三例均读 a[3]，只改变两次读取之间的写入。',
    cases:[run('没有写入',3),run('改写 a[3]',3,3),run('改写 a[2]',3,2),run('负数',1),run('越界前停下',4)]
  })
})()
