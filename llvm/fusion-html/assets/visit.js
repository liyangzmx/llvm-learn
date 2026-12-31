// Replay the same input forwards for calls, then backwards for returns.
// here is frame-local, while total belongs to the single shared environment.
window.stepLab('visit',[
  ['初值',[[0,0],[10,10]]],
  ['四张卡',[['normal','A、B、C、D'],['swap','交换 A 与 D'],['extra','让 C 也生效'],['skip','所有 count 为 0']]]
],(seed,mode)=>{
  const items=[['A',3,1],['B',-2,1],['C',4,Number(mode==='extra')],['D',5,1]]
  if(mode==='swap')[items[0],items[3]]=[items[3],items[0]]
  if(mode==='skip')items.forEach(item=>item[2]=0)
  const frames=[],saved=[],returned=[]
  let total=+seed,calls=0,rest=0
  function board(i){
    return `<div class="bench-strip"><strong>共用 total = ${total}</strong><span>存入 ${calls} 次</span></div>
      <div class="bench-grid">${items.map(([name,v,c],k)=>`<div class="bench-cell" ${k===i?'data-now':k>=saved.length?'data-blank':'data-past'}>
        <b>${name}</b><small>值 ${v}</small><small>计数 ${c}</small></div>`).join('')}</div>
      <div class="bench-strip"><span>↓ 去程 · 本层 here</span><span>回程 · 返回值 ↑</span></div>
      ${items.map(([name],k)=>`<div class="bench-row" ${k===i?'data-now':returned[k]!=null?'data-past':''}>
        <span>${k}　${name}</span><b>${saved[k]??'·'}</b><span>${returned[k]??'待返回'}</span></div>`).join('')}
      <div class="bench-row" ${i===4?'data-now':''}><span>4　基例</span><span>${returned[4]??'待进入'}</span></div>`
  }
  function step(i,ask,explain,hint){
    frames.push({board:board(i),ask,explain,hint,choices:[['next','下一步 →']],answer:'next'})
  }
  step(-1,'哪张卡会先触发存入？','只有 value 与 count 都为正，才调用 deposit。先预测第一张纸条上的数。','存入量是 value 加一的平方，纸条上写更新后的 total。')
  for(const [i,[name,v,c]] of items.entries()){
    const address=4096+i*12
    step(i,`去程 · 检查 ${name}，记录起点 ${address}`,
      v<=0?`从 ${address+4} 读到 ${v}，条件已经失败。跳过地址 ${address+8}。`:
      `从 ${address+4} 读到 ${v}，还要看 ${address+8} 处的 count。它是 ${c}。`,
      'value 在记录内偏移 4，count 偏移 8。每张卡占 12 字节。')
    const old=total,delta=(v+1)*(v+1),active=v>0&&c>0
    if(active){calls++;total+=delta}
    saved.push(active?total:0)
    step(i,`去程 · ${name} 留下 here = ${saved[i]}`,active?
      `存入 ${v+1} × ${v+1} = ${delta}，同一个计数器从 ${old} 变成 ${total}。记下 ${total}，再进入下一层。`:
      `这次没有调用 deposit。本层保留初值 0，共用的 total 仍为 ${total}。`,'回程会用到这里写下的值。不要用后来的 total 替换它。')
  }
  returned[4]=0
  step(4,'到达基例 · 返回 0','i 与 n 都是 4。此处没有第五张卡，也没有新的 here。','下一步把 0 交给下标 3 那一层的 rest。')
  for(let i=3;i>=0;i--){
    returned[i]=saved[i]+rest
    step(i,`回程 · ${items[i][0]} 交回 ${returned[i]}`,`本层 here 是 ${saved[i]}，下层交回 ${rest}。相加得到 ${returned[i]}。`,
      '回程只算 here + rest。共用计数器已停止更新。')
    rest=returned[i]
  }
  frames.push({board:board(-1),ask:`total = ${total}，返回 ${rest}`,explain:`四层分别留下 ${saved.join('、')}。只改变初值，每增加 1，返回值就增加 ${calls}。试着用另一组卡片检验。`})
  return frames
})
