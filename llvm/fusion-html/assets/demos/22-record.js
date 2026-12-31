(() => {
  'use strict'
  const {step, text, box, arrow} = window.demoArt
  function run(label, base, values) {
    const bytes = 4*values.length
    const steps = [], heap = new Map()
    let r, result
    const fields = 'xyzw'
    function frame(title, note, stage) {
      const lines = ['r ← malloc('+bytes+')',...values.map((n,i)=>'[r + '+4*i+'] ← '+n),'读出 r']
      let left = text(180,15,'ESEQ　先做动作，再取结果',17,'teal')
      lines.forEach((line,i)=>{
        const y = 32+i*37
        left += text(32,y+16,i===lines.length-1?'值':i+1,16,'muted') +
          box(62,y,266,32,line,stage===i?'hot':stage>i?'ok':'dim',17)
      })
      let right = text(180,15,'堆中的连续字节',17,'teal') +
        box(8,34,111,35,'r = '+(r??'?'),stage===0?'hot':'',17) +
        text(244,51,'共 '+bytes+' 字节',17)
      if (r) right += arrow(63,69,63,86,stage===0?'accent':'muted')
      for (let i=0;i<values.length;i++) {
        const y = 86+i*35, address=base+i*4
        const tone = stage===i+1?'hot':heap.has(address)?'ok':'dim'
        right += box(8,y,177,31,r?address+' ～ '+(address+3):'未分配',tone,16) +
          box(191,y,161,31,fields[i]+' = '+(heap.get(address)??'?'),tone,17)
      }
      right += text(180,240,result===undefined?'问号表示还没有写入':'交回整条记录的起点 '+result,17,'teal')
      steps.push(step(title,note,left,right))
    }
    frame('先算需要多少空间','有 '+values.length+' 个等宽整数字段，各占 4 字节，不需要额外填充。写下 '+values.length+' × 4 = '+bytes+'，先预留空间再写数据。',-1)
    r = base
    frame('分配成功，地址留在 r','本例假定 malloc 成功，交回 '+r+'。目前只知道这 '+bytes+' 个字节归记录所有，没有任何字段可以当成已经初始化的整数来读。',0)
    values.forEach((n,i)=>{
      const address = r+4*i
      heap.set(address,n)
      frame('给 '+fields[i]+' 写入 '+n,'起点为 '+r+' + '+4*i+' = '+address+'，该字段占到 '+(address+3)+'。'+
        (i?'相邻起点要隔开整整 4 字节。只加 1 会覆盖上一格的三个字节。':'第一格的偏移为零。写入操作改变堆中内容，r 本身保持不变。'),i+1)
    })
    result = r
    const last = result+bytes-4
    frame('记录地址 '+result+'，末字段值 '+heap.get(last),'表达式最后交出 r。沿这个地址加 '+(bytes-4)+'，从 '+last+' 处还能读回末字段 '+heap.get(last)+'。若交出的是最后写入的整数，就失去了记录的起点。',values.length+1)
    return {label,steps}
  }
  window.lessonDemo({
    title:'逐格构造一条记录，最后交回什么？',
    intro:'给每个整数字段分配 4 字节。换一组坐标或多加几个字段，看分配的字节数、每次写入的地址和整个表达式的值如何变化。',
    cases:[run('二维点',4096,[7,9]),run('三维点',2048,[-2,0,5]),run('四个分量',8000,[1,4,-8,0])],
    custom:{
      prompt:'先输入 1024～9984 之间、能被 4 整除的首址，再输入 1～4 个字段值，每个为 −99 至 99 的整数。用空格隔开。',
      initial:'3200 9 -4 7',
      run:s=>{
        const parts = s.trim().split(/\s+/), base=parts.shift()
        if (!/^\d{4}$/.test(base) || +base<1024 || +base>9984 || +base%4)
          throw Error('首址必须在 1024～9984 之间并且是 4 的倍数。')
        if (!parts.length || parts.length>4 || parts.some(v=>!/^-?\d{1,2}$/.test(v)))
          throw Error('首址后需要 1～4 个 −99 至 99 之间的整数。')
        return run(s,+base,parts.map(Number))
      }
    }
  })
})()
