window.stepLab('reuse',[
  ['下标 i',[3,4,1,0,2].map(i=>[i,i])],
  ['两关都过后',[['3','a[3] = 9'],['2','a[2] = 9'],['-1','不写入']]]
],(input,write)=>{
  const i=+input,j=+write,mem=[3,-2,0,5],p=4096+4*i
  const frames=[]
  let value='？',action='未执行',sum=3,reads=0
  function board(active,highlight){
    return `<div class="bench-strip"><span>首址 4096 · n = 4</span><strong>sum = ${sum}</strong></div>
      <div class="bench-grid">${mem.map((v,k)=>`<div class="bench-cell" ${k===highlight?'data-now':''}>
        <small>a[${k}]</small><b>${v}</b><small>${4096+k*4}</small></div>`).join('')}</div>
      ${[['i < 4',active===0?'？':i<4?'真':'假'],['a[i] > 0',value],['中途写入',action],['sum += a[i]',active===3?'选操作数':active===4&&reads===2?'完成':'未执行']].map(([s,v],k)=>
        `<div class="bench-row" ${k===active?'data-now':''}><span>${s}</span><b>${v}</b></div>`).join('')}
      <div class="bench-strip">原写法已读 ${reads} 次</div>`
  }
  frames.push({board:board(0),ask:'现在应当先做什么？',answer:'test',
    choices:[['load','先读 a[i]',i>=4?'4112 是末项之后，不能解引用。':'这个输入恰巧可以读。换成 i = 4，提前读就越过了数组。'],['test','先比较 i 和 4']],
    explain:'每次从 sum = 3 出发。写入只在两个条件都通过后发生。',hint:'试着用 i = 4 检验你的第一条指令。'})
  frames.push({board:board(1),ask:'求整个条件还要访问哪个地址？',answer:i<4?p:-1,
    choices:[4096,4100,4104,4108,4112,-1].map(a=>[a,a<0?'不用读':a,a===4112?'这是末项之后的位置。即使能算出指针，也不能从这里读取。':i>=4?'左边已经为假，短路规则让右边停下。':a===-1?'第一关通过了，还不知道该项的正负。':`这个地址对应下标 ${(a-4096)/4}。`]),
    explain:`${i} < 4 为${i<4?'真':'假'}。此时尚未读数组。`,hint:'先看第一关，再按每项四字节计算偏移。'})
  if(i<4){
    const first=mem[i]
    reads++
    value=first+(first>0?' · 真':' · 假')
    frames.push({board:board(1,i),ask:'下一步进入条件体吗？',answer:first>0,
      choices:[[false,'直接结束','正数已通过两关，条件体还有工作。'],[true,'进入条件体',`${first} 并不大于零。写入也在条件体内。`]],
      explain:`第一次从 ${p} 读到 ${first}。即使内存改变，这份旧值也不会自动更新。`,hint:'比较的是读出的有符号整数，零也走假路。'})
    if(first>0){
      action=j<0?'无':`a[${j}] ← 9`
      if(j>=0)mem[j]=9
      const changed=j===i
      frames.push({board:board(3,j),ask:'累加时最多能沿用哪些旧结果？',answer:changed?'address':'both',
        choices:[['none','都不能',`a 和 i 都没改，地址仍是 ${p}。`],['address','只用旧地址',`旧地址和这格内容都没变，还能省一次读。`],['both','地址与旧读数',`用旧数会得到 ${sum+first}，但 ${p} 中已经是 9。`]],
        explain:j<0?'两次读之间没有写入。':`写到地址 ${4096+4*j}。第一次读数来自 ${p}。`,hint:'比较写入和读取的位置，再问能否拿第一次的数做加法。'})
      sum+=mem[i];reads++
      frames.push({board:board(4,i),ask:`3 + ${mem[i]} = ${sum}`,
        explain:changed?`地址仍是 ${p}，旧读数 ${first} 已失效。这里还可以直接使用刚写入的 9。`:'两次读取同一个未被改写的元素。复用第一次的读数后，只读一次。'})
      return frames
    }
  }else value='跳过'
  frames.push({board:board(4),ask:'sum 仍为 3。',explain:reads?'只读了一次。试试下标 4，比较相同结果背后的读取次数。':'一次也没读。试试下标 1，比较相同结果背后的读取次数。'})
  return frames
})
