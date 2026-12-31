(() => {
  'use strict'
  const {step,text,box,cells,arrow}=window.demoArt
  function run(label,pairs){
    // Parallel semantics: read every source from the snapshot before this edge.
    const initial={a:3,b:8,c:5},steps=[]
    const target={...initial},naive={...initial},reg={...initial}
    for(const [d,s] of pairs){target[d]=initial[s];naive[d]=naive[s]}
    const remaining=pairs.map(pair=>pair.slice())
    const keys=Object.keys(initial)
    function record(title,note,active='',wrong=false){
      let left=box(8,8,80,36,'T')+box(8,172,80,36,'P')+box(272,172,80,36,'L')
        +arrow(48,44,48,168)+arrow(88,190,268,190)
        +arrow(88,26,140,26)+box(144,8,208,36,'Q　只在此处搬运','hot')
        +arrow(312,44,312,168)
      remaining.forEach(([dst,src],i)=>{
        left+=text(200,68+36*i,dst+' ← '+src,20,src==='t'?'teal':'ink')
      })
      if(!remaining.length)left+=text(200,100,'复制完成',18,'teal')
      left+=text(180,236,'Q 中尚未执行的复制',17,'muted')
      let right=cells(76,8,276,36,[...keys,'t'],-1,18)
      const row=(y,name,values,compare=false)=>{
        const tones=keys.map(k=>compare?(values[k]===target[k]?'ok':'hot'):active===k?'hot':'')
        return text(36,y+20,name,16)+cells(76,y,276,40,[...keys.map(k=>values[k]),values.t??'·'],[...tones,active==='t'?'hot':''])
      }
      right+=row(52,'旧值',initial)+row(100,'目标',target)
      right+=row(148,wrong?'照抄':'当前',wrong?naive:reg,wrong||!remaining.length)
      right+=text(180,220,wrong?'橙框：顺序执行与目标不符':'t 为临时位置，点号表示尚未用过',16,'muted')
      steps.push(step(title,note,left,right))
    }
    record('先把临界边 T → L 拆开','T 也能去 P，L 还接收来自 P 的值。把 T 这一路的复制放在新块 Q，避免影响另一条路。')
    record('所有源都取旧值','读 Q 中每一行右边的旧值，填入目标行。现在先预测，如果照抄第一行，会丢掉哪一个旧值？')
    const diff=keys.filter(k=>naive[k]!==target[k])
    record('试一次从上到下照抄','按纸面顺序写，'+diff.join('、')+' 得不到目标值。恢复旧值，改用下一个办法。','',true)
    while(remaining.length){
      const ready=remaining.findIndex(([d])=>!remaining.some(([,s])=>s===d))
      if(ready<0){
        const d=remaining[0][0]
        reg.t=reg[d]
        for(const pair of remaining)if(pair[1]===d)pair[1]='t'
        record('打破环，t ← '+d,'每个目的地的旧值都还要读。把 '+d+' 的旧值 '+reg.t+' 另存到 t，将原来读 '+d+' 的右侧改为读 t。','t')
      }else{
        const [[d,s]]=remaining.splice(ready,1)
        reg[d]=reg[s]
        record('安全写入 '+d+' ← '+s,'待办项中没有人再读旧 '+d+'。从 '+s+' 取出 '+reg[d]+'，写完后删掉这项复制。',d)
      }
    }
    record('逐格核对目标','a、b、c 得到 '+keys.map(k=>reg[k]).join('、')+'。'+(reg.t?'临时值在最后一次读取后即可释放。':'只要选择合适的先后顺序，这条链就不需要临时位置。'))
    return {label,steps}
  }
  window.lessonDemo({
    title:'拆开临界边，排出安全的复制顺序',
    intro:'假设 a、b、c 各占一个寄存器。对比交换、复制链和三元环，看看什么时候真需要临时位置。',
    cases:[run('两数交换',[['a','b'],['b','a']]),run('无环复制链',[['a','b'],['c','a']]),run('三元轮换',[['a','b'],['b','c'],['c','a']])]
  })
})()
