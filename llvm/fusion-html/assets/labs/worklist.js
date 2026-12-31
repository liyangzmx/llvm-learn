window.paperLab('worklist',[
  ['初始队列',['HLX','HXL','LHX','LXH','XHL','XLH'].map(k=>[k,[...k].join(' → ')])],
  ['X 读取',[['s','返回 s'],['i','返回 i']]]
],({strip,row,bag,cells,ask,end},order,read)=>{
  const q=[...order],live={H:[],L:[],X:[]},history=[]
  const use={H:['i','n'],L:['i'],X:[read]},succ={H:'LX',L:'H',X:''}
  const names=['i','n','s']
  const board=()=>strip('H → L、X　L → H','队首在左')+
    (q.length?cells(q,0):row('队列','空'))+
    Object.keys(live).map(k=>row(k+' 入口',bag(live[k]),k===q[0])).join('')+
    strip('已取出 '+(history.join(' → ')||'无'))
  while(q.length){
    const k=q[0],old=live[k]
    const out=names.filter(x=>[...succ[k]].some(t=>live[t].includes(x)))
    const next=names.filter(x=>use[k].includes(x)||(out.includes(x)&&!(k==='L'&&x==='i')))
    ask(board(),k+' 的新入口有哪些名字？',next,names,
      k+' 先读 '+use[k].join('、')+(k==='L'?'，再定义 i。':'。')+'出口取所有后继当前入口的并集。',
      '这次出口是 '+bag(out)+'。去掉定义，再并上先读到的名字。')
    live[k]=next
    history.push(q.shift())
    if(old.join()!==next.join())for(const t of Object.keys(live)){
      if(succ[t].includes(k)&&!q.includes(t))q.push(t)
    }
  }
  end(board(),'队列已空，共取出 '+history.length+' 次。','只把依赖新入口且尚未排队的块加到队尾。保持 X 的读取不变，换个顺序，哪种做法更早停？')
})
