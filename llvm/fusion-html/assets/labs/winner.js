window.paperLab('winner',[
  ['输入',[['mix','ifx=if'],['equal','if=ifx'],['alone','if'],['word','iff']]],
  ['同长优先',[['IF','关键字 IF 在前'],['ID','名字 ID 在前']]]
],({strip,row,cells,quiz,end},key,priority)=>{
  const src={mix:'ifx=if',equal:'if=ifx',alone:'if',word:'iff'}[key]
  const out=[]
  for(let p=0;p<src.length;){
    const start=p
    let last=''
    do{
      const c=src[p],slice=src.slice(start,p+1)
      const pass=c==='='?['EQ']:slice==='if'?['IF','ID']:['ID']
      const board=strip('本词从 '+start+' 开始','刚读 '+slice)+
        cells([...src].map((ch,i)=>[ch,i]),p)+row('刚才记住的候选',last||'无')
      quiz(board,'在当前位置结束，哪些规则能接受这整个词？',pass,['IF','ID','EQ'],
        '先保留所有成功的规则，再按优先级选一个候选。','IF 只认 if，ID 认一串小写字母，EQ 只认一个等号。')
      last=pass.length===2?priority:pass[0]
      p++
      if(c==='=')break
    }while(p<src.length&&src[p]!=='=')
    quiz(strip('候选词素 '+src.slice(start,p),'下一格 '+(src[p]||'末尾')), '现在应交出哪个种类？',last,['IF','ID','EQ'],
      '交出能走得最远的那个位置上的优先规则。','更长的名字会覆盖早先成功的 if。同长才看规则先后。')
    out.push(last)
  }
  end(strip(src),'交出 '+out.join('、')+'。','改一下 IF 和 ID 的顺序，观察 if 和 ifx 受到的影响是否相同。')
})
