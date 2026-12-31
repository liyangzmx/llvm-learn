(() => {
  'use strict'
  const {step,text,box}=window.demoArt
  const {draw}=window.sumGraph
  function run(label,stop,repeat){
    const target=stop?9:7,back=repeat?3:9
    const code=['s = 0','i = 0','若 i ≥ n，去 9','v = a[i]','若 v ≤ 0，去 '+target,
      's = s + v','i = i + 1','去 '+back,'返回 s']
    const jump={3:9,5:target,8:back},names={1:'E',3:'H',4:'T',6:'P',7:'L',9:'X'}
    const leaders=new Set([1]), steps=[], links=[],blocks=[]
    function record(title,note,focus=[],id='',lit=[]){
      let listing=''
      code.forEach((line,i)=>{
        const n=i+1,y=2+28*i
        if(focus.includes(n))listing+=box(4,y,348,26,'','hot')
        listing+=text(28,y+13,n,17,'muted')+text(92,y+13,line,17,'ink','start')
        if(leaders.has(n))listing+=text(64,y+13,names[n],18,'teal','middle',700)
      })
      const visible=blocks.map(b=>b.id)
      const labels=Object.fromEntries(blocks.map(b=>[b.id,b.id+' '+b.first+(b.last>b.first?'–'+b.last:'')]))
      const picture=blocks.length?draw({visible,labels,hot:[id],links,lit}):
        text(180,48,'从这里开始一个新块',18,'teal')+
        box(12,84,336,48,[...leaders].sort((a,b)=>a-b).join('　'),'hot')+
        text(180,184,'第一行、跳转目标、跳转后一行',17)
      steps.push(step(title,note,listing,picture))
    }
    record('先圈入口','把 sum 简写为 s。先在第 1 行标出入口 E，此后每发现一个块首就在行号旁写下块名。',[1])
    const targets=[...new Set(Object.values(jump))]
    targets.forEach(n=>leaders.add(n))
    record('找到所有显式跳转目标','读第 3、5、8 行右端的编号。多条跳转可以指向同一个目标，只需在那里切一次。',targets)
    const next=Object.keys(jump).map(n=>+n+1)
    next.forEach(n=>leaders.add(n))
    record('转移后的下一行也要切开','第 4、6 行可能由条件不成立时进入。即使第 8 行一定跳走，第 9 行也不能和它并成一块。',next)
    const sorted=[...leaders].sort((a,b)=>a-b)
    sorted.forEach((first,i)=>blocks.push({id:names[first],first,last:(sorted[i+1]||10)-1}))
    record('得到 '+blocks.length+' 个块',stop?'第 5 行改跳到 9，没有分支落到第 7 行。第 6 至 8 行因此合成一个 P 块。':!repeat?'第 8 行不再回跳，第 3 行不再是目标，入口 E 可以一直延伸到测试行。':
      '每块从已标记的行起步，止于下一块的前一行。图中块名旁是它覆盖的行号。')
    for(const {id,first,last} of blocks){
      const dest=[]
      if(jump[last])dest.push(jump[last])
      if(last!==8&&last<code.length)dest.push(last+1)
      const add=dest.map(n=>id+names[n])
      links.push(...add)
      record(id+' 的后继'+(add.length?'是 '+dest.map(n=>names[n]).join('、'):'为空'),
        (dest.length===2?'条件成立时去第 '+dest[0]+' 行，否则顺着纸面去第 '+dest[1]+' 行。':
          !dest.length?'返回不再连出边。全图共 '+links.length+' 条边。'+(repeat?'找一找哪条边会带回下一轮。':'第 8 行也去出口，最多处理一个元素。'):
          jump[last]?'无条件跳到第 '+dest[0]+' 行。不要额外补一条顺序边。':'块尾没有跳转，直接接到第 '+dest[0]+' 行。'),
        [last],id,add)
    }
    return {label,steps}
  }
  window.lessonDemo({
    title:'改一行跳转，重画控制流图',
    intro:'把九行指令切成块，逐块检查末行。对照两个变体，判断是箭头改了去向，还是连块的边界也变了。',
    cases:[run('正数求和',false,true),run('非正就退出',true,true),run('最多一项',false,false)]
  })
})()
