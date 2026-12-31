(() => {
  'use strict'
  const {step,text,box,cells,path,arrow}=window.demoArt
  const heading=s=>text(180,15,s,18,'teal','middle',700)
  const tone=(seen,id)=>seen.endsWith(id)?'hot':seen.includes(id)?'ok':''
  const track=(order,seen)=>cells(8,36,344,38,[...order],Array.from(order,id=>tone(seen,id)),20)
  const wait=(x1,y1,x2,y2,ink='muted')=>
    path('M'+x1+' '+y1+' V'+((y1+y2)/2)+' H'+x2+' V'+(y2-8),ink,2,'5 4')+
    arrow(x2,y2-9,x2,y2,ink)

  // The model checks the candidate order. A missing read is demonstrated
  // by aliasing r with a cell whose original content has yet to be saved.
  function memory(label,order){
    const steps=[],saved={},heap={p:4,q:5}
    const missing=['A','B'].filter(id=>order.indexOf(id)>order.indexOf('C'))
    const alias=missing.includes('A')?'p':'q'
    const key=alias==='p'?'A':'B'
    let seen='',lost=false
    function record(title,note){
      const ready=seen.includes('A')&&seen.includes('B')
      const verdict=seen.includes('C')?(lost?'过早写入':'已按序写入'):(ready?'可以写入':'尚需等待读取')
      const color=id=>lost&&missing.includes(id)?'accent':seen.includes(id)?'teal':'muted'
      let left=heading('实线传数值，虚线传顺序')
      left+=box(16,40,144,38,'A  读 *p',tone(seen,'A'))+box(200,40,144,38,'B  读 *q',tone(seen,'B'))
      left+=wait(106,78,106,110,color('A'))+wait(254,78,254,110,color('B'))
      left+=box(68,110,224,38,lost?'漏等 '+missing.join('、'):'等待 A 和 B',lost?'hot':ready?'ok':'dim')
      left+=wait(106,148,106,182,lost?'accent':ready?'teal':'muted')
      left+=box(28,182,156,38,'C  写 *'+alias+' = 9',tone(seen,'C'),17)
      left+=box(202,182,142,38,'D  x + y',tone(seen,'D'))
      left+=path('M36 78 V93 H9 V240 H258 V230','ink')+arrow(258,230,258,220,'ink')+arrow(319,78,319,182,'ink')
      let right=heading('r 与 '+alias+' 指同一格，尝试 '+order)+track(order,seen)
      right+=text(87,98,'内存中',17)+text(269,98,'已经取到手',17)
      for(const [i,id,ptr,v] of [[0,'A','p','x'],[1,'B','q','y']]){
        const y=115+i*46
        right+=box(8,y,160,36,'*'+ptr+' = '+heap[ptr],ptr===alias?tone(seen,'C'):'')
        right+=box(192,y,160,36,v+' = '+(saved[id]??'？'),tone(seen,id))
      }
      right+=text(180,229,verdict+'，和 = '+(saved.D??'？'),18,lost?'accent':'teal')
      steps.push(step(title,note,left,right))
    }
    record('先看 r 指向哪里','两格原来装着 4 和 5。让 r 与 '+alias+' 指向同一格。写入会改动内存，已经读到手的数却不会跟着变。')
    for(const id of order){
      seen+=id
      if(id==='A'||id==='B'){
        const ptr=id==='A'?'p':'q',v=id==='A'?'x':'y'
        saved[id]=heap[ptr]
        record(id+' 取出 '+saved[id],v+' 记下 *'+ptr+' 的当前值 '+saved[id]+'。'+
          (id===key&&lost?'这一次读来得太晚，原值已经被 9 盖掉。':'实线送出这个整数，虚线通知写入端这一次读已经完成。'))
      }else if(id==='C'){
        lost=missing.length>0
        heap[alias]=9
        record(lost?'C 抢先改了内存':'C 可以写入',lost?'按正确的图，C 还应等 '+missing.join('、')+'。故意忽略这项要求，把 *'+alias+' 改成 9，看看谁会读错。':'两次读都已完成。即使写入改掉其中一格，x 和 y 仍保留原值。')
      }else{
        const need=['A','B'].filter(x=>!seen.includes(x))
        if(need.length){
          record('加法缺少输入','D 还要等 '+need.join('、')+' 交出整数。数值边已经不满足，这份次序不能继续。')
          return {label,steps}
        }
        saved.D=saved.A+saved.B
        record('D 算出 '+saved.D,saved.A+' 加 '+saved.B+' 得 '+saved.D+'。'+(seen.includes('C')?'检查这两个输入是否都是写入之前的数。':'加法可以排在写入之前，离开本块还得等 C 做完。'))
      }
    }
    record(lost?'误得 '+saved.D:'返回 '+saved.D,lost?'应当返回 9。让 C 等两条虚线同时到齐，就能保护两次读，不必给 A 和 B 指定先后。':'先读出两个旧值以后，C 和 D 谁先都行。调换 A、B 再试一次。')
    return {label,steps}
  }

  function call(label,order){
    const steps=[],pair=['KE','ER']
    const pos=id=>order.indexOf(id)
    const between=pair.find(([a,b])=>pos(a)<pos('Q')&&pos('Q')<pos(b))
    const notes={
      K:'经函数地址调用 deposit。这一次存入 16，返回时 w0 中有 16。',
      E:'完成调用序列的收尾。纸上的 E 可以只是一道标记，无须另发一条机器指令。',
      R:'接出 w0 中的 16。这个整数要留到递归返回后使用，不能指望 w0 一直替它保管。',
      Q:'假定 Q 的工作独立，移到整组之前或之后都安全。'
    }
    let seen=''
    function record(title,note){
      let left=heading('虚线排先后，双线绑成组')
      for(const [i,id,name] of [[0,'K','调用'],[1,'E','收尾'],[2,'R','取回 w0']]){
        const y=37+84*i
        left+=box(12,y,188,38,id+'  '+name,tone(seen,id))
        if(i<2){
          const next=pair[i][1],bad=seen.includes('Q')&&pair[i]===between
          const ink=bad?'accent':seen.includes(next)?'teal':'muted'
          left+=wait(55,y+38,55,y+84,seen.includes(id)?'teal':'muted')
          for(const x of [149,155])left+=path('M'+x+' '+(y+38)+(bad?' v14 m0 18 v14':' v46'),ink,2.5)
          if(bad)left+=text(152,y+61,'×',20,'accent')
        }
      }
      left+=box(216,37,136,38,'Q  独立计算',tone(seen,'Q'),16)
      left+=text(284,108,'chain',17,'teal')+text(284,132,'只规定先后',16)
      left+=text(284,182,'glue',17,'teal')+text(284,206,'本轮排成组',16)
      let right=heading('尝试次序 '+order)+track(order,seen)
      right+=text(60,101,'检查边',16)+text(177,101,'先后',16)+text(301,101,'紧邻',16)
      pair.forEach(([a,b],i)=>{
        const y=118+48*i,done=seen.includes(b),ordered=pos(a)<pos(b)
        const split=seen.includes('Q')&&between===a+b
        right+=box(8,y,106,36,a+' → '+b,'',17)
        right+=box(124,y,106,36,!done?'待查':ordered?'通过':'颠倒',!done?'dim':ordered?'ok':'hot',17)
        right+=box(240,y,112,36,split?'被 Q 隔开':!done?'待查':!ordered?'颠倒':'通过',split||done&&!ordered?'hot':done?'ok':'dim',16)
      })
      const result=seen.includes('R')?(seen.includes('E')?'R 已接出 16':'R 还不能取回'):seen.includes('K')?'w0 中有 16':'等待回调'
      right+=text(180,231,result,18,'teal')
      steps.push(step(title,note,left,right))
    }
    record('先用虚线检查，再看双线','K、E、R 表示一次普通回调的三个步骤。先检查它们有没有颠倒，再看独立工作 Q 是否挤进了组内。')
    for(const id of order){
      seen+=id
      const broken=pair.find(([a,b])=>id===b&&!seen.includes(a))
      if(broken){
        record('先后颠倒',id+' 必须等 '+broken[0]+' 完成。连虚线的要求也不满足，停止这次尝试。')
        return {label,steps}
      }
      const split=id==='Q'&&between
      record(split?'Q 落进了组内':'轮到 '+id,split?'Q 落在 '+between[0]+' 和 '+between[1]+' 之间。先记下这条断开的双线，再把先后关系查完。':notes[id])
    }
    record(between?'不能插入':'整组通过',between?'虚线全部通过，双线却断开了一处。即使 Q 不会改动 w0，这一轮调度也要求整组移动。':'K、E、R 连在一起且顺序正确。把 Q 从一端移到另一端，也满足这两类约束。')
    return {label,steps}
  }
  window.lessonDemo({
    title:'先后有序，就能插空吗',
    intro:'按给定次序逐张摆卡片。先看两次读漏等一次会怎样，再看一次回调中，独立工作能放在哪些空隙。画面演算的是纸上模型。',
    cases:[memory('先读再写','ABDC'),memory('漏等 B','ACBD'),call('整组调度','KERQ'),call('组内插入','KEQR')],
    custom:{prompt:'将 A B C D（读、读、写、加）或 K E R Q（调用、收尾、取回、独立计算）各用一次，排成四个字母。',initial:'KQER',run:s=>{
      const order=s.toUpperCase().replace(/\s/g,'')
      if(order.length===4){
        const ids=[...order].sort().join('')
        if(ids==='ABCD')return memory(order,order)
        if(ids==='EKQR')return call(order,order)
      }
      throw Error('可试 BCAD 或 QKER。选同一组的四个字母，每个恰好一次。')
    }}
  })
})()
