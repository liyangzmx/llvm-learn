(() => {
  'use strict'
  const {step,text,box,path,arrow}=window.demoArt
  const positions={
    E:[178,53,92,'E　看 a'], B:[246,107,92,'B　看 b'],
    A:[56,163,104,'A　加一'], C:[178,163,104,'C　加一'],
    J:[301,163,110,'J　直跳'], T:[115,163,112,'T　加一'],
    R:[178,226,148,'R　返回']
  }
  // Each arc ends at the edge of a block. The long ones bend around the other paths.
  const lines={
    EA:[[144,68,56,148],'真',78,96], EB:[[211,68,240,92],'假',254,74],
    BC:[[222,122,178,148],'真',175,130], BJ:[[270,122,301,148],'假',311,130],
    AR:[[56,178,126,211]], CR:[[178,178,178,211]], JR:[[301,178,230,211]],
    BR:[[270,122,301,148,301,178,230,211],'假',311,130],
    ET:[[144,68,98,148],'真',95,96], BT:[[222,122,142,148],'真',160,128],
    TR:[[115,178,154,211]], ER:[[144,68,28,130,28,178,126,211],'真',66,94]
  }
  // Successors of a conditional block are in true, false order.
  function graph(phase,skip){
    const edges={E:['A','B'],B:['C','J'],A:['R'],C:['R'],J:['R'],R:[]}
    if(phase>=1){
      edges.B[1]='R'
      delete edges.J
    }
    if(phase===2){
      edges.E[0]=skip?'R':'T'
      edges.B[0]='T'
      edges.T=['R']
      delete edges.A
      delete edges.C
    }
    return edges
  }
  function trace(edges,x,a,b,store){
    const states=[]
    let id='E',seen=0
    while(id){
      const test=id==='E'?a:b
      const next=edges[id][edges[id].length===2&&!test?1:0]
      if('ACT'.includes(id))x++
      if(id==='J'&&store)seen++
      states.push({id,next,x,seen})
      id=next
    }
    return states
  }
  function draw(title,edges,states,index,store,highlight=[]){
    const current=states[index],visited=states.slice(0,index+1).map(s=>s.id)
    const hot=id=>highlight.includes(id)||id===current?.id
    let svg=text(6,15,title,17,'ink','start',700)
    if(current)svg+=text(354,15,'x = '+current.x+'　计数 '+current.seen,16,'teal','end')
    for(const [u,targets] of Object.entries(edges))for(const v of targets){
      const tag=u+v,[points,label,x,y]=lines[tag]
      const chosen=highlight.includes(tag)||(current?.id===u&&current.next===v)
      const passed=visited.some((n,i)=>n===u&&visited[i+1]===v)
      const tone=chosen?'accent':passed?'teal':'muted'
      if(points.length>4)svg+=path('M'+points.slice(0,-2).join(' '),tone,chosen?3:2)
      if(chosen)svg+=path('M'+points.slice(-4).join(' '),tone,3)
      svg+=arrow(...points.slice(-4),tone)
      if(label)svg+=text(x,y,label,15,tone,'middle',chosen?750:500)
    }
    for(const id of Object.keys(edges)){
      const [cx,cy,w,name]=positions[id]
      let label=store&&id==='J'?'J　计数 +1':name
      if(id==='R'&&visited.includes(id))label+=' '+current.x
      svg+=box(cx-w/2,cy-15,w,30,label,hot(id)?'hot':visited.includes(id)?'ok':current?'dim':'',16)
    }
    return svg
  }
  function run(label,x,a,b,fault=''){
    const steps=[],store=fault==='store',skip=fault==='skip'
    const before=graph(0),folded=graph(1),after=graph(2,skip)
    const original=trace(before,x,a,b,store),trial=trace(after,x,a,b,store)
    const input='x = '+x+'，a = '+a+'，b = '+b
    const left=(i,mark)=>draw('原图',before,original,i,store,mark)
    const right=(i,mark)=>draw('改写后',after,trial,i,store,mark)
    const reference=left(original.length-1)
    steps.push(step('先猜返回值和计数',input+'。真走标有「真」的边，假走另一条。'+
      (store?'这次 J 会给调用者的计数器加一，初值为 0。':'A 和 C 各给 x 加一，J 只跳到 R。'),
      left(-1,['E']),draw('只看进入 J 的路',before,original,-1,store,['BJ','J','JR'])))
    for(const [i,s] of original.entries()){
      const note=s.id==='E'?'a 为 '+a+'，走向 '+s.next+'。'+(a?'这条路根本不会查看 b。':'接着还要看 b。'):
        s.id==='B'?'b 为 '+b+'，走向 '+s.next+'。沿图继续追踪，先不改任何边。':
        s.id==='J'?(store?'J 把计数改成 1，然后跳到 R。':'经过 J 时 x 和计数都保持原值。'):
        s.id==='R'?'记下原图的返回值 '+s.x+' 和计数 '+s.seen+'。改写后两项都要核对。':
        '进入 '+s.id+'，把 '+x+' 加一得到 '+s.x+'。下一站是公共出口 R。'
      steps.push(step('沿原图走到 '+s.id,note,left(i),draw('待改的两段加法',before,original,-1,store,['A','C'])))
    }
    steps.push(step('把 B 的假边直接接到 R',store?'故意绕过一条有写入的路径。先记下 J 做的事，稍后检查损失。':
      'b 为假时原来经过 J 才到 R。去掉中转后，B 的真边仍指向 C。按图追两条边，别把顺序落入的路径丢了。',
      left(-1,['BJ','J','JR']),draw('折叠 J',folded,trial,-1,store,['BR'])))
    steps.push(step('把两份加法合为 T',skip?'故意把 E 的真边接到 R。B 的真边进 T，假边绕过 T。哪条路少做了一件事？':
      '原先进入 A 和 C 的两条真边都接到 T。B 的假边仍然绕开加法。接下来用同一组输入验算。',
      draw('合并前',folded,trial,-1,store,['EA','A','BC','C']),right(-1,[skip?'ER':'ET','BT','T'])))
    for(const [i,s] of trial.entries()){
      const note=s.id==='E'||s.id==='B'?(s.id==='E'?'a 为 '+a:'b 为 '+b)+'，下一站是 '+s.next+'。'+
        (s.next==='R'?'这条边直接去出口，途中没有写入。':'沿高亮的边继续。'):
        s.id==='T'?'在 T 把 '+x+' 加一得到 '+s.x+'。虽然两条边可以进入 T，本次只走了其中一条。':
        '改写后返回 '+s.x+'，计数为 '+s.seen+'。和原图对照，两项都相同吗？'
      steps.push(step('沿新图走到 '+s.id,input+'。'+note,reference,right(i)))
    }
    const p=original.at(-1),q=trial.at(-1)
    const badValue=p.x!==q.x,badStore=p.seen!==q.seen
    const verdict=badValue?'漏掉了一次加法':badStore?'返回相同，计数却少了一次':'这条路径的两项结果一致'
    const why=badValue?'E 的真边跳过了加法。把它从 R 改接到 T，才能返回 '+p.x+'。':
      badStore?'原图计数为 1，改写后为 0。保留 J 中的写入，或只在 B 的假边上执行它，不能把它挪到所有人都会经过的 R。':
      '原图和新图都返回 '+p.x+'，计数都是 '+p.seen+'。再换一组条件，检查另外的路径。'
    steps.push(step(verdict,why,reference,right(trial.length-1)))
    return {label,steps}
  }
  window.lessonDemo({
    title:'删掉中转块，哪两条边要接回加法？',
    intro:'从 C 函数 finish 出发，先走原图，再折叠跳转、合并尾部。最后两个案例分别漏掉一次加法和一次写入。',
    cases:[run('a 为真',8,1,1),run('只有 b 为真',8,0,1),run('都为假',8,0,0),
      run('错接出口',8,1,0,'skip'),run('丢失写入',8,0,0,'store')],
    custom:{prompt:'依次输入 x（0～99）、a 和 b（0 或 1），用空格分隔。按正确改写验算。',initial:'23 0 1',run:s=>{
      if(!/^\d{1,2}\s+[01]\s+[01]$/.test(s))throw Error('请填写 0～99 的整数和两个 0 或 1，例如 23 0 1。')
      return run(s,...s.split(/\s+/).map(Number))
    }}
  })
})()
