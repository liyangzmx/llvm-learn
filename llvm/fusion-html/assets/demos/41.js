(() => {
  'use strict'
  const {step,text,box,arrow,path}=window.demoArt
  // Each rule pays for the part of the spine below it, stopping at "need".
  // Leaves s, a, i are already available. Keep the winning backpointer.
  const rules={S:[1,0], A:[2,1], L:[3,2], I:[3,0], P:[4,3], M:[4,2], X:[4,0]}
  const ops=['','左移 2','地址加','读数','累加']
  const priceOf=(choice,cost)=>choice.map(r=>cost[r]).join(' + ')
  function run(label,index,whole){
    const steps=[],cost={S:1,A:1,L:2,I:index,P:1,M:2,X:whole}
    const best=[{cost:0,code:[]}],quotes=[]
    function capture(title,note,row,selected='',emitted=''){
      const phase=!!selected
      let tree=text(12,16,'s + a[i]',20,'ink','start',700)+text(280,16,phase?'谁来做':'最低成本',16,'teal')
      const top=i=>36+(4-i)*56
      for(let i=1;i<4;i++)tree+=arrow(160,top(i),160,top(i+1)+36)
      for(const [i,leaf] of [[1,'i'],[2,'a'],[4,'s']]){
        const y=top(i)
        tree+=box(12,y,48,36,leaf,'',20)+arrow(60,y+18,100,y+18)
      }
      for(let i=1;i<=4;i++){
        const owner=[...selected].find(r=>rules[r][0]>=i&&rules[r][1]<i)
        const tone=phase?(owner===row?'hot':emitted.includes(owner)?'ok':'dim'):row===i?'hot':best[i]?'ok':'dim'
        const y=top(i)
        tree+=box(100,y,120,36,ops[i],tone)+path('M220 '+(y+18)+' h20','muted',1,'3 4')
        tree+=box(240,y,88,36,owner||best[i]?.cost?.toString()||'·',tone,20)
      }
      let bill=text(8,16,phase?'按依赖发射':'每条指令的单价',18,'teal','start',680)
      bill+=text(352,16,'I = '+index+'　X = '+whole,17,'ink','end')
      if(!quotes.length){
        Object.entries(cost).forEach(([key,v],j)=>{
          const x=8+j*50
          bill+=box(x,52,44,76)+text(x+22,72,key,18,'teal')+text(x+22,106,v,22)
        })
        bill+=text(180,164,'先从最下面的左移算起',19)+text(180,208,'寄存器里的 s、a、i 代价为 0',17,'muted')
      }else{
        quotes.forEach(({code,cost:sum},j)=>{
          const codeText=code.join(''),y=36+j*48
          const winner=codeText===(selected||best.at(-1).code.join(''))
          bill+=box(8,y,344,40,'',winner?'ok':'')
          bill+=text(20,y+20,codeText,18,'ink','start',700)+text(184,y+20,priceOf(code,cost),17)
          bill+=text(336,y+20,'= '+sum+(winner?' ✓':''),18,winner?'teal':'ink','end',700)
        })
        const status=phase?'已发射　'+([...emitted].join(' → ')||'等待子树'):ops[row]+'　最低成本 '+best[row].cost
        bill+=box(8,200,344,44,status,'hot',18)
      }
      steps.push(step(title,note,tree,bill))
    }
    capture('给四个运算找指令','左图从下往上读。S、A、L、P 各做一件事。I 一口气完成移位、地址相加与读数，M 会读数并累加，X 能做完整棵树。',0)
    for(let i=1;i<=4;i++){
      quotes.length=0
      for(const [key,[root,need]] of Object.entries(rules)){
        if(root!==i)continue
        quotes.push({cost:best[need].cost+cost[key],code:[...best[need].code,key]})
      }
      const winner=quotes.slice().sort((a,b)=>a.cost-b.cost||a.code.length-b.code.length)[0]
      best.push(winner)
      const tie=quotes.filter(q=>q.cost===winner.cost).length>1
      const why=['','S 把 i 左移两位，得到第 i 个整数的字节偏移。i 已就绪，只付一条 S 的钱。',
        'A 本身花 1，还要先用 S 求偏移。把两笔相加才得到可用的地址。',
        'L 需要算好的地址。I 直接用 a 和 i，不再另收 S 和 A 的费用。',
        'P 需要取出的值，M 只需要地址，X 只需要原来的三个输入。分别沿回指找到各自的账单。'][i]
      capture('给「'+ops[i]+'」报价',why+(tie?' 最低价相同，约定选指令条数少的方案。':''),i)
    }
    const {code,cost:total}=best[4],selected=code.join('')
    let emitted=''
    for(const r of code){
      emitted+=r
      const last=emitted===selected
      const notes={S:'先移位拿到字节偏移。',A:'把偏移和基址相加。',I:'含比例索引的读取已经包下下面三层。',L:'按地址读出数组元素。',M:'从算好的地址读数，并加给 s。',P:'把已经读出的数加给 s。',X:'整棵树只用一条指令。'}
      capture('发射 '+r+(last?'，总代价 '+total:''),notes[r]+(last?' 这套指令一共花 '+total+'。换一张价目表，再看相同的树会怎样切分。':' 右边仍保留树根报价，左侧同字母的节点只付一次钱。'),r,selected,emitted)
    }
    if(total!==Math.min(5,index+1,4,whole))throw Error('selection cost')
    return {label,steps}
  }
  window.lessonDemo({title:'给运算树报价，再逐条发射指令',intro:'选一张价目表，看哪个模式接管了加载。先比总代价，同价时再比指令条数。每次只把所需的子树算进来。',
    cases:[run('正文价目表',2,5),run('I 涨到 3',3,5),run('I 涨到 4',4,5),run('X 降到 2',2,2)],
    custom:{prompt:'用空格分隔 I、X 两种指令的代价，各填 1～9。',initial:'4 4',run:s=>{
      const pair=s.match(/^([1-9])\s+([1-9])$/)
      if(!pair)throw Error('需要两个 1～9 的整数，例如 4 4。')
      return run('I = '+pair[1]+'，X = '+pair[2],+pair[1],+pair[2])
    }}})
})()
