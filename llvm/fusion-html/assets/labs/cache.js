window.paperLab('cache',[
  ['第四次访问',[['256','256，仍在第 0 组'],['272','272，改到隔壁组']]],
  ['组内路数',[['2','两路'],['1','一路'],['3','三路']]]
],({strip,row,cells,quiz,end},third,ways)=>{
  const count=Number(ways),sets=[[],[]],result=[]
  const board=()=>strip('8 组，每行 16 字节','左端最近用过')+
    sets.map((s,i)=>row('组 '+i+' 的块号',s.join('、')||'空')).join('')+
    row('已经访问',result.join(' ')||'无')
  for(const address of [0,128,0,Number(third),128,0]){
    const block=address/16,index=block%8,set=sets[index]
    const hit=set.includes(block),replace=!hit&&set.length===count
    const q=board()+row('访问地址 '+address,'块号 '+block)
    if(address===Number(third))quiz(q,'这次应查哪一组？',index,[0,1,7],
      '块号除以 8 取余数。','块 16 回到第 0 组，块 17 落入第 1 组。')
    const answer=hit?'hit':replace?set.at(-1):'fill'
    quiz(q,'这一次如何处理？',answer,[['hit','命中'],['fill','填空位'],...[0,8,16,17].map(b=>[b,'挤走块 '+b])],
      hit?'命中后移到最左边。':replace?'满了才挤走最右边的块。':'这一组还有空位。',
      '只在对应组内找同一个块。检查是否已经装满 '+count+' 路。')
    if(hit)set.splice(set.indexOf(block),1)
    if(replace)set.pop()
    set.unshift(block)
    result.push(hit?'中':'失')
  }
  end(board(),'六次访问中缺失 '+result.filter(v=>v==='失').length+' 次。',
    '让第三个不同的块改去隔壁组，或保持组数、改变路数再比较。后者同时改变了缓存总容量。')
})
