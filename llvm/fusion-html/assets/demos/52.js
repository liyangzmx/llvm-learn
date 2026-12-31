(() => {
  'use strict'
  const {step, text, box, cells, arrow} = window.demoArt
  const layout={A:'a',B:'bc',C:'ad',D:'abcde'}, all='abcde'
  function run(label, type, field, base) {
    const own=layout[type], column=all.indexOf(field)
    const fixed=[...all.slice(0,all.indexOf(own.at(-1))+1)].map(f=>own.includes(f)?f:'空')
    const table=[...all].map(f=>own.indexOf(f)+1)
    const slot=table[column], gap=4*(fixed.length-own.length)
    const steps=[]
    function frame(title,note,stage) {
      let left=text(180,17,'读 '+type+'.'+field+'　每格 4 字节',18,'teal') +
        cells(8,43,344,35,[0,1,2,3,4,5],stage===1?column+1:stage===3?slot:-1,16)
      function draw(y,title,data,index) {
        left+=text(180,y,title,17)
        for(const [j,v] of ['头',...data].entries()) {
          const x=8+58*j
          const tone=j===index?'hot':v==='空'?'dim':''
          left+=box(x,y+22,54,40,v,tone,17)
        }
      }
      draw(101,'统一偏移',fixed,stage===1||stage===4?column+1:-1)
      draw(188,'紧排字段',[...own],stage===2?0:stage>=3?slot:-1)
      let right=text(180,17,type+' 的描述表',18,'teal') +
        cells(8,43,344,35,[...all],stage===2?column:-1) +
        cells(8,102,344,35,table.map(v=>v||'—'),stage>=2?column:-1)
      if(stage>=2) right+=arrow(40.8+69.6*column,78,40.8+69.6*column,102,'accent')
      right+=text(180,166,'对象首址 '+base,17,'muted') +
        text(180,199,stage>=1?'统一偏移　+'+4*(column+1)+' → '+(base+4*(column+1)):'0 号格留给对象头',18) +
        text(180,232,stage>=3?'紧排字段　+'+4*slot+' → '+(base+4*slot):'横线表示没有这个字段',18,'teal')
      steps.push(step(title,note,left,right))
    }
    frame('先把起点约定清楚','为方便比较，假定两种布局都有 4 字节的对象头，数据都从 1 号格开始。图中的空槽真的占空间，行末没有方框的部分不分配。',0)
    frame('统一布局用第 '+(column+1)+' 格','按 a 到 e 排出全局顺序。'+field+' 在数据区的偏移为 '+4*column+'，再算上对象头，距整个对象开头 '+4*(column+1)+' 字节。',1)
    frame('查 '+type+' 的描述表，得到 '+slot,'紧排时从对象头找到所属类的共享描述表。按字段名 '+field+' 查这一列，取出的是槽号。它还没有换算成字节地址。',2)
    frame('按槽号换算地址',base+' + '+slot+' × 4 = '+(base+4*slot)+'。'+
      (slot===column+1?'这次两种偏移恰好相同，换一个类可能就不同了。':column<own.length?'若直接套用统一偏移，读到的将是 '+own[column]+'。':'若直接套用统一偏移，会越过本对象紧排后的数据区。'),3)
    frame('统一布局 '+(base+4*(column+1))+'，紧排 '+(base+4*slot),
      '统一布局每份对象占 '+(fixed.length+1)*4+' 字节，紧排后占 '+(own.length+1)*4+' 字节，相差 '+gap+' 字节。这里没有把每个类共用的描述表计入单个对象的大小。',4)
    return {label,steps}
  }
  window.lessonDemo({
    title:'同一个字段名，在不同对象里要加多少？',
    intro:'把字段留在全局固定位置，或者挤紧后查类描述表。两种方案都从带有对象头的同一首址出发，算出目标地址，再数空槽。',
    cases:[run('C 的 d','C','d',4096),run('D 的 d','D','d',4096),run('B 的 b','B','b',2048)],
    custom:{
      prompt:'输入类名.字段和首址。A 有 a，B 有 b、c，C 有 a、d，D 有 a～e。首址为 1024～9976 中 4 的倍数。',
      initial:'B.c 3000',
      run:s=>{
        const m=/^([A-D])\.([a-e])\s+(\d{4})$/.exec(s.trim())
        if(!m || !layout[m[1]].includes(m[2])) throw Error('请选择该类拥有的字段，例如 C.d 4096。')
        if(+m[3]<1024 || +m[3]>9976 || +m[3]%4) throw Error('首址应为 1024～9976 中 4 的倍数。')
        return run(s,m[1],m[2],+m[3])
      }
    }
  })
})()
