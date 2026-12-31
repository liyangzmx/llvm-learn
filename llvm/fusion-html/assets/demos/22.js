(() => {
  'use strict'
  const {step,text,box} = window.demoArt
  const width = {tag:1,value:4,count:2}
  const align = (p,a) => p + (a-p%a)%a
  function run(label,order,skipTail = false,row = 1,col = 2,field = 'count') {
    const steps = [], bytes = [], offsets = {}
    const cols = 3, start = 4096
    let stride, rowBase, itemBase, result
    function record(title,note,active,stage) {
      let left = text(180,20,order.join('  →  '),20,'teal')
      for (let j=0;j<(stride || 12);j++) {
        const x = 8 + j%4*88, y = 40 + Math.floor(j/4)*60
        const name = bytes[j]
        const tone = name && name === active ? 'hot' : !name ? 'dim' : name === '填充' ? '' : 'ok'
        left += box(x,y,80,52,'',tone)
          + text(x+40,y+14,'+'+j,16,'muted')
          + text(x+40,y+36,name || '·',16,tone === 'hot' ? 'accent' : 'ink')
      }
      if (stride <= 8) left += text(180,188,'+'+stride+' 已是下一项的起点',17,'muted')
      left += text(180,236,stride ? `候选步长 ${stride} 字节` : `下一空位 +${bytes.length}`,18,'teal')
      let right = text(180,20,`table[${row}][${col}].${field}`,20,'teal')
      for (let j=0;j<6;j++) {
        const r = Math.floor(j/cols), c = j%cols
        const x = 8+c*116, y = 40+r*72
        const hot = r === row && (stage === 'row' && c === 0 || c === col && ['item','field'].includes(stage))
        const tone = hot ? 'hot' : stride ? 'ok' : 'dim'
        right += box(x,y,112,64,'',tone)
          + text(x+56,y+18,`[${r}][${c}]`,16,'muted')
          + text(x+56,y+44,stride ? start+j*stride : j === 0 ? start : '·',20,hot ? 'accent' : 'ink')
      }
      right += text(180,200,stride ? `行宽 ${cols} × ${stride} = ${cols*stride} 字节` : '先算一项，再算整行',17,'muted')
      const message = result ? (skipTail ? '× 错误地址 ' : '起点 ')+result+'，宽 '+width[field]+' 字节'
        : itemBase ? '项首址 '+itemBase : rowBase ? '行首址 '+rowBase : '表首址 '+start
      right += text(180,236,message,19,skipTail && stride ? 'accent' : 'teal')
      steps.push(step(title,note,left,right))
    }
    record('从第一项的第 0 字节开始','左图每格一个字节，每行四格。右图每格是整个 Item。约定各字段的对齐等于自身宽度。')
    for (const name of order) {
      const p = bytes.length, w = width[name], offset = align(p,w)
      offsets[name] = offset
      while (bytes.length < offset) bytes.push('填充')
      for (let i=0;i<w;i++) bytes.push(name)
      record(`${name} 从 +${offset} 开始`,`下一空位为 +${p}，起点要是 ${w} 的倍数。`+
        (p === offset ? '正好对齐。' : `先空出 ${offset-p} 字节。`)+`字段占 ${w} 字节，结束边界为 +${bytes.length}。`,name)
    }
    const end = bytes.length, size = align(end,4)
    stride = skipTail ? end : size
    while (bytes.length < stride) bytes.push('填充')
    record(skipTail ? '故意漏掉尾部填充' : '补齐一整个 Item',skipTail
      ? `最后一个字段结束在 +${end}。若直接以此为步长，第二项将从 ${start+stride} 开始，已经不满足四字节对齐。后面只算错例，不实际访问。`
      : `最大对齐为 4，结束边界从 ${end} 向上取到 ${size}。尾部填充 ${size-end} 字节，每项都能从四的倍数开始。`,'填充')
    rowBase = start + row*cols*stride
    record(`找到第 ${row} 行`,`一行有三项。第 ${row} 行的起点为 ${start} + ${row} × (3 × ${stride}) = ${rowBase}。`,null,'row')
    itemBase = rowBase + col*stride
    record(`在第 ${row} 行选中第 ${col} 列`,`列下标 ${col} 表示要跳过 ${col} 个完整对象。项首址为 ${rowBase} + ${col} × ${stride} = ${itemBase}。`,null,'item')
    result = itemBase + offsets[field]
    const expected = start + (row*cols+col)*size + offsets[field]
    record(`${field} 的候选起点为 ${result}`,`${itemBase} + ${offsets[field]} = ${result}。`+
      (skipTail ? `前面五项各少算两字节，落点比真实地址 ${expected} 早了 ${expected-result} 字节。`
        : `字段相对项首址的偏移是 ${offsets[field]}，从 ${result} 起取 ${width[field]} 个字节才是读取 ${field}。`),field,'field')
    return {label,steps}
  }
  const original = ['tag','value','count']
  window.lessonDemo({
    title:'沿着字段布局走到二维数组的一项',
    intro:'在首址 4096 放两行三列 Item。看字段顺序怎样改变整行的跨度，再算最后一个 count 在哪里。重排表示另写一份结构体声明。改输入可选其他字段和位置。',
    cases:[run('原声明',original),run('改字段顺序',['value','count','tag']),run('漏补尾部',original,true)],
    custom:{
      prompt:'按原声明访问 table。行下标为 0 或 1，列下标为 0～2，字段可选 tag、value、count。',
      initial:'table[0][1].value',
      run:s=>{
        const m = /^table\[([01])\]\[([012])\]\.(tag|value|count)$/.exec(s)
        if (!m) throw Error('请检查下标和字段名，例如 table[0][1].value。')
        return run(s,original,false,+m[1],+m[2],m[3])
      }
    }
  })
})()
