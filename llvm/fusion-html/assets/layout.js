// One cell is one byte. A row break every four cells exposes the alignment.
window.stepLab('layout',[
  ['字段顺序',[['tvc','tag, value, count'],['tcv','tag, count, value'],['vct','value, count, tag'],['ctv','count, tag, value'],['vtc','value, tag, count'],['cvt','count, value, tag']]]
],order=>{
  const fields={t:['tag',1],v:['value',4],c:['count',2]},frames=[]
  const cells=Array(12).fill(''),offsets={}
  let pos=0
  function board(stride){
    return `<div class="bench-strip"><b>首址 4096</b><span>每格一字节 · 每行四格</span></div>
      <div class="bench-grid">${cells.map((key,i)=>`<div class="bench-cell" ${i===pos&&!stride?'data-now':!key?'data-blank':key==='空'?'':'data-past'}>
        <small>+${i}</small><strong>${key==='空'?'填充':key?fields[key][0]:i>=stride?'下一项':i===pos?'↳':'·'}</strong></div>`).join('')}</div>
      <div class="bench-strip">${Object.entries(offsets).map(([k,v])=>`<span>${fields[k][0]} @ +${v}</span>`).join('')||'↳ 指出首个空位'}</div>`
  }
  for(const key of [...order,'end']){
    const end=key==='end',[name,size]=end?['下一项',4]:fields[key]
    const start=Math.ceil(pos/size)*size
    frames.push({board:board(),ask:`${name} 最早从哪个偏移开始？`,answer:start,
      choices:Array.from({length:13},(_,k)=>[k,'+'+k,k<pos?'那里已经分配给前面的字段或填充。':k%size?`${4096+k} 不能被 ${size} 整除。`:'对齐满足了，但还能再往前。']),
      explain:end?`字段用到偏移 ${pos-1}。数组每一项都必须按 4 字节对齐。`:`${name} 占 ${size} 字节，起点按 ${size} 字节对齐。↳ 标的是首个空位。`,
      hint:`从 +${pos} 向后找第一个 ${size} 的倍数，包括 +${pos} 本身。`})
    cells.fill('空',pos,start)
    if(!end){
      offsets[key]=start
      cells.fill(key,start,start+size)
      pos=start+size
    }else pos=start
  }
  const at=4096+2*pos+offsets.v
  frames.push({board:board(pos),ask:'a[2].value 的地址是多少？',answer:at,
    choices:[...new Set([4096+offsets.v,4096+pos+offsets.v,4096+pos*2+1,4096+14+offsets.v,at])].sort((a,b)=>a-b).map(v=>[v,v]),
    explain:`数组至少三项，每项 ${pos} 字节。第一个索引跨整个结构体，第二个索引在结构体里面选字段。`,hint:'首址加上两倍步长，再加 value 在单项里的字节偏移。'})
  frames.push({board:board(pos),ask:`4096 + 2 × ${pos} + ${offsets.v} = ${at}`,
    explain:`字段共 7 字节，填充 ${pos-7} 字节。换一种声明顺序，比较每项大小与 value 的起点。`})
  return frames
})
