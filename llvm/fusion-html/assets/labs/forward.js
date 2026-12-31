window.paperLab('forward',[
  ['根指向',[['A','A，保留两条路'],['B','B，只到达一条路'],['U','U，进入环']]],
  ['扫描 A 的次序',[['BC','先 B 后 C'],['CB','先 C 后 B']]]
],({strip,cells,row,quiz,end},root,order)=>{
  const size={A:24,B:16,C:16,D:8,U:8,V:8}
  const fields={A:[...order],B:['D'],C:['D'],D:[],U:['V'],V:['U']}
  const offsets={},queue=[]
  let scan=0,free=0
  const board=()=>strip('根 → '+root,'A → B、C','B、C → D','U ⇄ V')+
    cells(Object.keys(size).map(k=>[k+' 占 '+size[k],k in offsets?'新址 '+offsets[k]:'未复制']),-1,3)+
    row('scan = '+scan+'，free = '+free,'待扫 '+(queue.join(' ')||'空'))
  const follow=(src,n)=>{
    const old=n in offsets
    quiz(board(),src+' → '+n+'，现在要做什么？',old?'old':'copy',
      [['copy','在 free 复制'],['old','复用转发地址'],['drop','丢弃引用']],
      n+' 的新址是 '+(old?offsets[n]:free)+'。'+(old?'free 不动。':'free 增加 '+size[n]+'。'),
      '先看旧对象有没有记下新址。即使副本还没扫描，也不能再复制一遍。')
    if(!old){offsets[n]=free;free+=size[n];queue.push(n)}
  }
  follow('根',root)
  while(queue.length){
    const head=queue[0]
    for(const n of fields[head])follow(head,n)
    quiz(board(),head+' 的字段已看完，scan 增加多少？',size[head],[0,8,16,24],
      '跨过当前对象的整个副本。','即使没有发现新对象也要跨过这一块。')
    scan+=size[queue.shift()]
  }
  end(board(),'两个游标在 '+free+' 相遇。','复制顺序为 '+Object.keys(offsets).join('、')+'。'+
    (root==='U'?'回到 U 时它已经有副本，环不会让队列无限延长。':'换一下 A 的字段次序或根，观察位置和可达集合分别怎样变化。'))
})
