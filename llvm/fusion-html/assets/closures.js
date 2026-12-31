window.stepLab('closures',[
  ['绑定方式',[['share','同组共享'],['copy','getA 读副本'],['mixed','getA 连到 B']]],
  ['调用顺序',[['aa','A 连加两次'],['ab','A、B 各加一次'],['ba','先读再交替加']]]
],(mode,order)=>{
  const env={A:0,B:10},bindings={incA:'A',getA:'A',incB:'B',getB:'B'}
  if(mode==='copy'){env.C=env.A;bindings.getA='C'}
  if(mode==='mixed')bindings.getA='B'
  const seq={aa:['incA','incA','getA','getB'],ab:['incA','incB','getA','getB'],ba:['getA','incB','incA','getB','getA']}[order]
  const frames=[],results=[],ideal={A:0,B:10},expected=[]
  function board(active,selected){
    return `<div class="bench-strip"><span>闭包 → 环境</span><span>inc 加一再读，get 只读</span></div>
    <div class="bench-grid" style="--cols:2">${Object.entries(bindings).map(([name,key])=>
      `<div class="bench-cell" ${active===name?'data-now':''}>${name} → ${key}</div>`).join('')}</div>
    <div class="bench-grid" style="--cols:${Object.keys(env).length}">${Object.entries(env).map(([key,num])=>
      `<div class="bench-cell" ${selected===key?'data-now':''}><small>环境 ${key}${key==='C'?' · 副本':''}</small><b>x = ${num}</b></div>`).join('')}</div>
    <div class="bench-strip">${seq.map((name,i)=>`<span ${i===results.length?'data-now':''}>${name} · ${results[i]??'？'}</span>`).join('')}</div>`
  }
  for(const name of seq){
    const key=bindings[name],inc=name.startsWith('inc'),group=name.slice(-1)
    const desc=mode==='share'?'同一次创建的 inc 和 get 共享一个环境。':mode==='copy'?'C 在创建时复制了 A 的初值。C 与 A 分开保存。':'getA 的环境指针误连到了 B。请按图实际执行。'
    frames.push({board:board(name),ask:`这次执行 ${name}，代码会去哪里找 x？`,answer:key,
      choices:Object.keys(env).map(k=>[k,'环境 '+k,`从 ${name} 出发，读它保存的环境指针。${desc}`]),
      explain:desc,hint:'跟着橙色框里的箭头走。相同代码可以配不同的环境。'})
    const val=env[key]+Number(inc)
    frames.push({board:board(name,key),ask:`${name} 这次返回几？`,answer:val,
      choices:[...new Set([...Object.values(env),...Object.values(env).map(v=>v+1),0])].sort((a,b)=>a-b).map(v=>[v,v]),
      explain:`环境 ${key} 里现在是 ${env[key]}。${inc?'先改这一格，再取新值。':'只读取这一格，其他环境不参与。'}`,
      hint:inc?'给框出的 x 加一。':'直接读出框中的数，不执行加法。'})
    env[key]=val
    results.push(val)
    ideal[group]+=Number(inc)
    expected.push(ideal[group])
  }
  const d=results.findIndex((v,i)=>v!==expected[i])
  frames.push({board:board(),ask:`返回序列　${results.join('、')}`,explain:d<0?'两组各自共享一份状态。试着改掉 getA 的环境，预测最先变化的一次返回。':
    `与同组共享相比，第 ${d+1} 次调用 ${seq[d]} 首次不同。应得 ${expected[d]}，实际读到 ${results[d]}。同组共享时依次得到 ${expected.join('、')}。`})
  return frames
})
