(() => {
  'use strict'
  const {step, text, box, arrow, cells} = window.demoArt
  function run(label, roots) {
    const steps=[], blocks=[...'ABCDE'], next={A:'C',B:'D',C:'E',D:'B'}
    const queue=[], marks=new Set(), free=[], survivors=new Set()
    function discover(id) {
      if (!id || marks.has(id)) return false
      marks.add(id)
      queue.push(id)
      return true
    }
    function frame(title,note,active,phase) {
      const pos={A:[52,110],C:[180,110],E:[308,110],B:[114,197],D:[246,197]}
      let left=text(180,17,'程序根　'+(roots.join('、')||'无'),17,'teal')
      for(const [id,[x,y]] of Object.entries(pos)) {
        const dead=free.includes(id)
        const tone=active===id?'hot':dead?'dim':marks.has(id)||survivors.has(id)?'ok':''
        left+=box(x-38,y-22,76,44,dead?'空':id,tone)
        if(roots.includes(id)) {
          left+=text(x,y-64,'根',15,'teal')+arrow(x,y-53,x,y-22,'teal')
        }
        if(!dead && next[id]) {
          const [to]=pos[next[id]], dy=id==='B'?-8:id==='D'?8:0
          const dx=Math.sign(to-x)*38
          left+=arrow(x+dx,y+dy,to-dx,y+dy,id===active?'accent':'muted')
        }
      }
      const list=free.join(' → ')
      let right=text(180,17,phase?'从 A 到 E 依次清扫':'已标记的对象只需入队一次',17,'teal') +
        cells(8,42,344,37,blocks,blocks.indexOf(active)) +
        cells(8,87,344,37,blocks.map(id=>free.includes(id)?'空':survivors.has(id)?'活':marks.has(id)?'✓':'·'),blocks.indexOf(active)) +
        text(180,151,'待查后继　'+(queue.join('、')||'无'),17) +
        text(180,186,'空闲表　从表头开始',16,'muted') +
        box(8,204,344,42,list || '空表',list?'ok':'dim',18)
      steps.push(step(title,note,left,right))
    }
    frame('先找来自程序的根','五个对象各占一个块。A 经 C 到 E，B 和 D 互相引用。程序直接握住的指针画在块上方。仅仅有别的对象指过来能证明它活着吗？')
    for(const id of roots) discover(id)
    frame('先标记根直接指向的块',roots.length?'给 '+roots.join('、')+' 打勾，放入队尾。打勾表示已发现，出队时再检查它们的后继。':'没有根，队列从一开始就是空的。B 和 D 虽然互相引用，也都没有从根出发的路径。')
    while(queue.length) {
      const id=queue.shift(), to=next[id]
      const added=discover(to)
      frame('从队首取出 '+id,!to?id+' 没有后继，直接检查下一项。':
        id+' 指向 '+to+'。'+(added?'第一次见到它，先打勾，再加入队尾。':'它已经有勾了，不重复入队。这样即使遇到环也能结束。'),id)
    }
    frame('标记结束，开始顺序清扫','队列为空，已标记 '+marks.size+' 个对象。接下来逐块查看。活块留在原位并清掉本轮标记。死块的空间可以改用来存空闲表的后继。',null,true)
    for(const id of blocks) {
      const live=marks.delete(id)
      const old=free[0]
      if(live) survivors.add(id)
      else free.unshift(id)
      frame(live?'保留 '+id:'回收 '+id,live?'这一块有勾。清掉标记供下次使用，图中以“活”记录本次判定。':
        '这一块没有勾。'+(old?'把块内链接指向旧表头 '+old+'，再把表头改为 '+id+'。':'此前空闲表为空，让它成为第一个空闲块。'),id,true)
    }
    frame('保留 '+survivors.size+' 块，回收 '+free.length+' 块',
      (survivors.has('B')?'从根能到达环中的一员，B、D 都要保留。':'从根找不到 B、D，两者即使互相引用也都能回收。')+
      (free.length?'本轮按地址递增清扫、每次插入表头，空闲表依次为 '+free.join(' → ')+'。':'所有块都活着，空闲表仍为空。'),null,true)
    return {label,steps}
  }
  window.lessonDemo({
    title:'给对象图换一组根，哪些块能重新分配？',
    intro:'跟着标记队列走遍可达对象，再按地址顺序清扫五个等长块。看看一个环何时整组保留，何时整组回到空闲表。',
    cases:[run('根指向 A',['A']),run('根指向环',['D']),run('两边都能到达',['A','B'])],
    custom:{
      prompt:'输入程序根直接指向的块，用大写 A～E 连写，每个字母最多一次。只写一个 - 表示没有根。',
      initial:'CE',
      run:s=>{
        const ids=s.trim()
        if(ids==='-') return run('没有根',[])
        if(!/^[A-E]{1,5}$/.test(ids) || new Set(ids).size!==ids.length)
          throw Error('请输入不重复的大写字母 A～E，例如 CE，或用 - 表示空集。')
        return run(ids,[...ids])
      }
    }
  })
})()
