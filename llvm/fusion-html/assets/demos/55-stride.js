(() => {
  'use strict'
  const {cells,text,step}=window.demoArt
  function run(input){
    if(!/^[1-8]$/.test(input))throw Error('请用 1 到 8 表示能容纳的缓存块数。')
    const capacity=Number(input), steps=[]
    function scan(column){
      let misses=0
      const cache=[]
      return j=>{
        const blocks=[],marks=[]
        for(let k=0;k<8;k++){
          const row=column?k:j,col=column?j:k
          const b=2*row+Math.floor(col/4), hit=cache.indexOf(b)
          if(hit<0)misses++
          else cache.splice(hit,1)
          cache.unshift(b)
          if(cache.length>capacity)cache.pop()
          blocks.push(b);marks.push(hit<0?'hot':'ok')
        }
        const current=marks.filter(t=>t==='hot').length
        const svg=text(180,19,(column?'逐列，第 '+j+' 列':'逐行，第 '+j+' 行'))+
          text(180,56,'块号，粗框为这次没找到的块',16)+cells(7,78,346,38,blocks,marks,16)+
          text(180,141,'缓存从近到远，容量 '+capacity,16)+
          cells(7,163,346,38,Array.from({length:capacity},(_,i)=>cache[i]??'·'),0,16)+
          text(180,230,'本步缺失 '+current+' 次，累计 '+misses+' 次',17)
        return {svg,misses,current}
      }
    }
    const row=scan(false),col=scan(true)
    for(let j=0;j<8;j++){
      const a=row(j),b=col(j)
      const title=j===7?'逐行缺失 '+a.misses+' 次，逐列 '+b.misses+' 次':'各读 '+8*(j+1)+' 个整数'
      const note=j===0?'每格是一块的编号，一个块能装四个整数。两边都从空缓存开始。上排读完后，下排最左是刚刚用过的块。':
        j===4?'第 4 列从零算起，已经越过第一个四整数边界。第二组的块号全部变成奇数。':
        j===7?'完全相联并且每次淘汰最久没用的块。'+(capacity===8?'八个位置刚好能留住整列的八块，因此两种次序缺失总数相等。':'逐列要等另外七块都访问一遍才会重用原块。这里只有 '+capacity+' 个位置，轮到它时已经被逐出。'):
        '逐行新增 '+a.current+' 次缺失，逐列新增 '+b.current+' 次。试着从上一步缓存中找出这一列的第一个块，再依次检查其余七个。'
      steps.push(step(title,note,a.svg,b.svg))
    }
    return {label:capacity+' 个位置',steps}
  }
  window.lessonDemo({title:'缓存从七个位置变成八个，会发生什么？',intro:'按行连续存放的 8 × 8 整数矩阵，每四个整数占一块。两边分别逐行和逐列，每按一次下一步就各读八项。下标从零开始。',
    cases:['4','7','8'].map(run),custom:{prompt:'输入缓存能同时容纳的块数，范围为 1 到 8。',initial:'2',run}})
})()
