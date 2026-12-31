window.paperLab('natural',[
  ['图的变化',[['normal','原图'],['direct','去掉 T → L'],['side','增加 E → L']]]
],({strip,graph,bag,ask,end},mode)=>{
  const edges=['EH','HX','HT','TP','TL','PL','LH'].filter(k=>mode!=='direct'||k!=='TL')
  if(mode==='side')edges.push('EL')
  const valid=mode!=='side',vertices=[...'EHTPLX']
  ask(graph({},edges,'LH'),'L → H 是按支配关系判定的回边吗？',valid?'yes':'no',[['yes','是'],['no','否']],
    '只看边的形状不够，必须先确定从 E 到 L 能否绕过 H。','盖住 H，检查有没有别的办法先到 L。')
  if(!valid){
    end(graph({H:'-',L:'+',E:'+'},edges,'EL'),'E → L 绕过了 H。','图中仍有环，但 H 不支配 L，不能使用这一条边按本章算法构造单入口自然循环。')
    return
  }
  const seen=new Set(['H','L']),stack=['L']
  const board=()=>graph(Object.fromEntries([...seen].map(k=>[k,k===stack.at(-1)?'*':'+'])),edges)+
    strip('已收 '+bag([...seen]),'栈顶在右　'+(stack.join(' ')||'空'))
  while(stack.length){
    const k=stack.at(-1)
    const fresh=vertices.filter(x=>edges.includes(x+k)&&!seen.has(x))
    ask(board(),'弹出 '+k+'，要新压入谁？',fresh,vertices,
      '只接收还没见过的直接前驱。若有两个，按 T、P 的次序压栈。','找箭头指向 '+k+' 的块。H 在初始化时已经收入集合，不再展开。')
    stack.pop()
    for(const x of fresh){seen.add(x);stack.push(x)}
  }
  end(board(),'自然循环含 '+seen.size+' 个块。','从 L 倒走，遇到 H 就停。去掉 T 到 L 的直达边会改变入栈顺序，看看集合变不变。')
})
