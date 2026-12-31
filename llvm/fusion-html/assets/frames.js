window.stepLab('frames',[
  ['triangular(n)',[3,0,1,2,4].map(v=>[v,'n = '+v])]
],input=>{
  const stack=[],frames=[]
  let sp=4096,a0=+input,ra='M'
  function board(slot=''){
    return `<div class="bench-strip">教学机 · 低地址在上 · 每帧 16 字节</div>
      <div class="bench-grid" style="--cols:3">${[['SP',sp],['A0',a0],['RA',ra]].map(([k,v])=>
        `<div class="bench-cell" ${slot===k?'data-now':''}><small>${k}</small><b>${v}</b></div>`).join('')}</div>
      <div class="bench-strip"><span>+0 存 n</span><span>+8 存返回位置</span></div>
      ${stack.map(({base,n,ret},index)=>`<div class="bench-row" ${index?'data-past':'data-now'}>
        <span>${base} · n=${n}</span><span>${base+8} · RA=${ret}</span></div>`).join('')||'<div class="bench-row" data-blank>当前没有栈帧</div>'}
      <div class="bench-strip"><span>4096　外部调用者</span><span>已用 ${4096-sp} 字节</span></div>`
  }
  const addresses=(...xs)=>xs.sort((a,b)=>a-b).map(x=>[x,x])
  while(a0){
    const base=sp-16
    frames.push({board:board('SP'),ask:`n = ${a0}，新帧从哪儿开始？`,answer:base,
      choices:addresses(base,sp-8,sp,sp+16),explain:'每层要留下 n 和传入的 RA，后面才能接着做加法。M 回外部，L 回函数内。',hint:'栈向小地址增长。当前 SP 减去一整帧的大小。'})
    sp=base
    stack.unshift({base,n:a0,ret:ra})
    frames.push({board:board('RA'),ask:'下一次 call 刚执行完跳转，新一层收到什么？',answer:'enter',
      choices:[['keep',`A0 = ${a0}，RA = L`,'没有缩小 n，会再次递归到同样的规模。'],['outer',`A0 = ${a0-1}，RA = M`,'直接回到外部会跳过尚未完成的加法。'],['enter',`A0 = ${a0-1}，RA = L`]],
      explain:`已在 ${sp} 保存 ${a0}，在 ${sp+8} 保存 ${ra}。接下来用 n − 1 递归。`,hint:'每次递归都要回到同一条 call 后的位置 L。'})
    a0--;ra='L'
  }
  frames.push({board:board('A0'),ask:'n = 0，怎样返回？',answer:'ret',
    choices:[['push','再留 16 字节','这层不会发出 call，无需保存旧值。'],['pop','先给 SP 加 16','零这一层没有占用栈帧，不能替别人释放。'],['ret',`直接回 ${ra}`]],
    explain:'基例的返回值已经在 A0 里。',hint:'检查有没有需要等递归结束再做的事。'})
  while(stack.length){
    const {n,ret}=stack[0]
    frames.push({board:board(),ask:'回到 L。旧 n 和旧 RA 分别从哪儿读？',answer:'slots',
      choices:[['early',`${sp+16} 和 ${sp+24}`,'先释放再按相同偏移读，就越过了当前这一帧。'],['slots',`${sp} 和 ${sp+8}`],['swap',`${sp+8} 和 ${sp}`,'这两个槽的用途倒过来了。']],
      explain:`下层交回 ${a0}。先拿回本层保存的值，再归还 16 字节。`,hint:'从 SP 开始的四字节装 n，再隔四字节才是返回地址。'})
    ra=ret
    const result=n+a0
    frames.push({board:board('RA'),ask:'做完加法并归还这帧后，带着什么数回哪里？',answer:'sum',
      choices:[['other',`${result} → ${ra==='L'?'M':'L'}`,'数值对了。去向要看刚从本层取回的 RA。'],['sum',`${result} → ${ra}`],['skip',`${a0} → ${ra}`,'这是下层的结果，尚未加上本层的 n。']],
      explain:`t = ${n}，A0 = ${a0}。RA 已恢复为 ${ra}。`,hint:'计算 t + A0。M 回外部调用者，L 继续完成上一层加法。'})
    a0=result
    stack.shift()
    sp+=16
  }
  frames.push({board:board(),ask:`triangular(${input}) = ${a0}，回到 ${ra}。`,
    explain:`SP 已回到 4096。峰值用了 ${16*input} 字节，${+input+1} 次调用中有一次没有建帧。`})
  return frames
})
