(() => {
  'use strict'
  const {step,text,box,arrow,cells}=window.demoArt
  function run(depth,k){
    const steps=[],values=['X','Y'],sites=['A','B'].map(u=>[u,...['W','V'].slice(0,depth)])
    const tags=sites.map(row=>row.slice(Math.max(0,row.length-k)).join('')||'空')
    const sets=new Map()
    const same=tags[0]===tags[1]
    const label=set=>'{ '+[...set].join(', ')+' }'
    function record(title,note,n){
      const left=text(180,16,'调用点从外到内，最多记 '+k+' 个',17)
        +sites.map((row,j)=>{
          const y=48+j*93
          return text(26,y+19,values[j],18)+arrow(41,y+19,61,y+19)
            +row.map((u,t)=>box(64+t*62,y,48,38,u,n===0?'':t<row.length-k?'dim':'hot')
              +(t===row.length-1?arrow(112+t*62,y+19,257,y+19):arrow(112+t*62,y+19,125+t*62,y+19))).join('')
            +box(258,y,92,38,'原样返回',n===j+2?'hot':'',16)
            +text(180,y+59,n?'保留标签　'+tags[j]:'从 '+row[0]+' 出发',16,'muted')
        }).join('')
        +text(180,237,n?'虚框表示被截去的调用点':'X 和 Y 是两个不同对象',16,'muted')
      const right=text(180,16,'同一标签的实参合在一起',17)
        +[...sets].map(([tag,set],j)=>box(19,43+j*47,110,38,tag,'ok',17)+arrow(130,62+j*47,160,62+j*47)
          +box(162,43+j*47,178,38,label(set),tags[n-2]===tag?'hot':'ok')).join('')
        +(!sets.size?box(30,58,300,42,'尚未收集实参','dim',17):'')
        +text(180,149,'返回 A　　　　　　返回 B',16,'muted')
        +cells(12,169,336,39,tags.map(t=>n>=4?label(sets.get(t)):'？'),n>=4?['hot','hot']:['dim','dim'])
        +text(180,235,n===5?'用摘要代入　A 得 X，B 得 Y':'只分析这个函数的指向集合',16,'muted')
      steps.push(step(title,note,left,right))
    }
    record('两个调用，分别传 X 和 Y','被调函数把传进来的指针直接返回。两条路线'+(depth?'中间共同经过 '+depth+' 层包装函数。':'都没有中间层。')+'猜猜分析器能否知道每次拿回的是谁。',0)
    record('从右端取出调用串','只记离被调函数最近的 '+k+' 个调用点。'+
      (k===0?'长度为零时所有路线共用空标签。':same?'两条路都丢掉了最外层的区别。':'最外层的 A 和 B 仍在各自的标签里。'),1)
    tags.forEach((t,j)=>{
      if(!sets.has(t))sets.set(t,new Set())
      sets.get(t).add(values[j])
      record('把 '+values[j]+' 放到标签「'+t+'」下',j&&same?'这个标签已经收到了 X。把 Y 加进去，原来的一份记录变成了两个可能对象。':
        '给这个标签开一份记录，加入实参可能指向的对象 '+values[j]+'。',j+2)
    })
    record(same?'两次返回都带回 X 和 Y':'A 只带回 X，B 只带回 Y','函数没有改动指针。查表时沿各自的标签取回结果。'+
      (same?'两个对象都是分析给出的候选，运行时每次调用仍只会返回一个指针。':'两份记录分别保留了各自的实参。'),4)
    record('至少记 '+(depth+1)+' 个调用点，当前'+(same?'未区分':'已区分'),'共同的末尾长 '+depth+'。要保留最外层的 A 与 B，还得多留一位。也可以记住“返回集合等于输入集合”的函数摘要，在每个调用点分别代入。',5)
    return {label:'中间 '+depth+' 层　保留 '+k+' 位',steps}
  }
  window.lessonDemo({
    title:'保留几个调用点，才分得清两份实参',intro:'从 A、B 传进两个不同对象。改变共同经过的包装层数和调用串长度，检查每次返回可能指向谁。',
    cases:[run(1,1),run(1,2),run(0,0)],
    custom:{prompt:'输入包装层数 0～2 和保留的调用点数 0～3，用空格分开。',initial:'2 3',run:value=>{
      const m=/^([0-2])\s+([0-3])$/.exec(value.trim())
      if(!m)throw Error('请按 1 2 的格式输入，第一项是 0～2，第二项是 0～3。')
      return run(+m[1],+m[2])
    }}
  })
})()
