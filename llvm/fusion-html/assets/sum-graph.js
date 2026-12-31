// The six-block running example from chapter 25, shared with domination, loops and SSA.
(() => {
  'use strict'
  const {path,arrow,box}=window.demoArt
  const nodes=Array.from('EHTPLX'),edges=['EH','HT','HX','TP','TL','PL','LH']
  const at={E:[44,40],H:[176,40],X:[308,40],T:[176,132],P:[308,132],L:[176,224]}
  // Coordinates are centers. Each edge has its own ports, including the alternate entry E→L.
  const routes={
    ET:[44,60,44,132,132,132], EX:[84,40,264,40], EH:[84,40,132,40], HX:[216,40,264,40], HT:[176,60,176,108],
    TP:[216,132,264,132], TL:[184,152,184,200], PL:[308,152,308,224,220,224],
    LH:[152,204,152,180,108,180,108,84,152,84,152,64],
    EL:[44,60,44,224,132,224], TX:[200,112,200,84,308,84,308,64],
    PH:[308,152,308,212,108,212,108,84,152,84,152,64],
    LX:[216,236,352,236,352,80,316,80,316,64]
  }
  function draw({links=edges,visible=nodes,hot=[],marked=[],lit=[],labels={},ghost=[]}={}){
    const lines=links.map(e=>{
      const color=lit.includes(e)?'accent':'muted'
      const points=routes[e].slice(), y=points.pop(), x=points.pop()
      return (points.length>2?path('M'+points.join(' '),color):'')+
        arrow(points.at(-2),points.at(-1),x,y,color)
    }).join('')
    return lines+visible.map(n=>{
      const [x,y]=at[n]
      return box(x-40,y-20,80,40,labels[n]||n,
        hot.includes(n)?'hot':marked.includes(n)?'ok':ghost.includes(n)?'dim':'',16)
    }).join('')
  }
  const pred=(n,links=edges)=>links.filter(e=>e[1]===n).map(e=>e[0])
  function dominate(links=edges){
    // Synchronous rounds. Every vertex is reachable for the variants used here.
    let dom=Object.fromEntries(nodes.map(n=>[n,n==='E'?[n]:nodes]))
    const rounds=[dom]
    for(;;){
      const after={}
      for(const n of nodes)after[n]=n==='E'?[n]:nodes.filter(d=>d===n||pred(n,links).every(p=>dom[p].includes(d)))
      rounds.push(after)
      if(nodes.every(n=>dom[n].length===after[n].length))break
      dom=after
    }
    const parent={}
    for(const n of nodes.slice(1)){
      const strict=dom[n].filter(d=>d!==n)
      parent[n]=strict.find(p=>strict.every(d=>dom[p].includes(d)))
    }
    return {dom,rounds,parent}
  }
  window.sumGraph={draw,nodes,edges,pred,dominate}
})()
