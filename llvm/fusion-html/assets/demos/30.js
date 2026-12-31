(() => {
  'use strict'
  const {step,text,box,arrow}=window.demoArt
  const {draw,edges,nodes,dominate,pred}=window.sumGraph
  function run(label,links){
    const steps=[]
    const {rounds,parent,dom}=dominate(links)
    const cfg=focus=>draw({links,hot:focus,lit:links.filter(e=>focus.includes(e[1]))})
    rounds.forEach((row,r)=>{
      const before=rounds[r-1],changed=before?nodes.filter(n=>row[n].length!==before[n].length):[]
      let table=text(180,16,'第 '+r+' 轮　·　每列都是候选必经点',18,'teal')
      nodes.forEach((n,i)=>{
        const y=36+i*36
        table+=text(24,y+16,n,18,'ink','middle',700)
        nodes.forEach((d,j)=>{
          const kept=row[n].includes(d),lost=!kept&&before?.[n].includes(d)
          table+=box(48+j*52,y,48,32,kept?d:lost?'×':'·',lost?'hot':kept?'':'dim',17)
        })
      })
      const detail=changed.includes('L')?'L':changed[0]
      const explanation=r===0?'每行属于一个块。E 只能以自身为必经点，其余行先填满，再逐轮排除。':
        !detail?'所有行与上一轮相同。接下来删除每行中的自己，从剩下的点里找最近的一个。':
        '例如 '+detail+'，取上轮 '+pred(detail,links).join('、')+' 的行'+(pred(detail,links).length>1?'求交集':'')+
        '，再补上 '+detail+' 本身，留下 '+row[detail].join('、')+'。叉号表示本轮刚排除。'
      steps.push(step(!r?'从最大候选集开始':!detail?'再查一轮，结果稳定':'同轮只读旧表',explanation,cfg(changed),table))
    })
    // Lay out each subtree in as many columns as it has leaves.
    const children=n=>nodes.filter(k=>parent[k]===n)
    const size=n=>children(n).reduce((sum,k)=>sum+size(k),0)||1
    const pitch=344/size('E'),points={}
    const rise=208/Math.max(...nodes.map(n=>dom[n].length-1))
    function place(n,offset,depth){
      points[n]=[8+(offset+size(n)/2)*pitch,24+depth*rise]
      for(const k of children(n)){
        place(k,offset,depth+1)
        offset+=size(k)
      }
    }
    place('E',0,0)
    let tree=''
    for(const n of nodes.slice(1)){
      const [x,y]=points[n],[u,v]=points[parent[n]]
      tree+=arrow(u+Math.sign(x-u)*16,v+16,x,y-16,n==='L'?'accent':'muted')
    }
    for(const n of nodes){
      const [x,y]=points[n]
      tree+=box(x-32,y-16,64,32,n,n==='L'?'hot':n===parent.L?'ok':'')
    }
    const why=parent.L==='P'?'删去 T→L 后，必须先经过 P。':
      parent.L==='T'?'T→L 允许绕开 P，但每条来路都经过 T。':'新边 E→L 连 H 和 T 都能绕过。'
    steps.push(step('连成树，L 的父亲是 '+parent.L,
      '先看控制流图，再看支配树。'+why+' L 的严格支配点有 '+dom.L.filter(n=>n!=='L').join('、')+'，离它最近的是 '+parent.L+'。',cfg(['L']),tree))
    return {label,steps}
  }
  window.lessonDemo({
    title:'同一个汇合点，谁是它的父亲',
    intro:'改变一条边，同步重算支配集，再把最近的严格支配点连成树。变体只讨论图的结构。',
    cases:[run('原图',edges),run('删 T → L',edges.filter(e=>e!=='TL')),run('添 E → L',[...edges,'EL'])]
  })
})()
