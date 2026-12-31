window.paperLab('issue',[
  ['先发哪次读',[['A','先发 A'],['C','先发 C']]],
  ['读单元',[['fast','两次读的延迟均为 3'],['slow','C 延迟为 5'],['gap','两次读至少隔 2 周期']]]
],({strip,row,cells,quiz,end},first,unit)=>{
  const prev={A:[],B:['A'],C:[],D:['C'],E:['B','D']}
  const duration={A:3,B:1,C:unit==='slow'?5:3,D:1,E:1}
  const time={},issued=[],priority=[first,first==='A'?'C':'A','B','D','E']
  const names=Object.keys(prev),gap=unit==='gap'?2:1
  const board=t=>strip('A → B ↘ E','C → D ↗ E','第 '+t+' 周期')+
    row('每周期发射一条','两读至少隔 '+gap+' 周期')+
    cells(names.map(k=>[k+' / '+duration[k],k in time?'到 '+time[k]+' 可用':'未发']),-1,3)+
    row('已发射，· 表示等待',issued.join(' ')||'空')
  for(let t=0;!('E' in time);t++){
    const ready=names.filter(k=>!(k in time)&&prev[k].every(p=>time[p]<=t)&&
      (prev[k].length||!t||t>=gap))
    const next=priority.find(k=>ready.includes(k))
    const choices=names.filter(k=>!(k in time))
    quiz(board(t),'各字母后是延迟。现在能发射哪些？若都不能，直接核对。',ready,choices,
      next?'本轮发 '+next+'。并列时按所选的读顺序，其次先 B 后 D。':'这格要留空。时钟继续向前走。',
      '未发射的前驱没有结果。到达标明的周期就能用，还要检查读单元。')
    issued.push(next||'·')
    if(next)time[next]=t+duration[next]
  }
  end(board(time.E),'结果到第 '+time.E+' 周期可用。',
    'B 在 '+time.B+' 交货，D 在 '+time.D+' 交货。最后一次相加要等齐两个数，再用一个周期。')
})
