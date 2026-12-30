(() => {
  'use strict'
  // In the order emitted in examples/aarch64/sum.s, after the loop setup.
  const loop=['ldr  w10, [x8], #4','subs x9, x9, #1','bic  w10, w10, w10, asr #31','add  w0, w10, w0','b.ne .LBB0_2']
  const number=n=>n==null?'—':String(n).replace('-','−')
  const text=(x,y,label,size=17,color='ink',anchor='start',weight=560)=>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" style="fill:var(--${color})">${label}</text>`
  const box=(x,y,w,h,on=false)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="var(--${on?'tint':'panel'})" stroke="var(--${on?'accent':'rule'})" stroke-width="${on?2:1}"/>`
  function draw(a,{p,n,v,s,z},line,index,small){
    const w=small?392:680, h=small?476:330
    const rows=[['x8','下次读取的地址',p,0],['x9','还剩几个元素',n,1],['w10','本轮数据',v,line===0?0:2],['w0','累计的和',s,3]]
    let g=text(12,23,'数组 · 每格 4 字节',16,'muted')
    g+=text(w-12,23,'第 '+(index+1)+' 轮 / 共 '+a.length+' 轮',16,'teal','end')
    const cw=(w-16)/a.length
    a.forEach((v,i)=>{
      const x=8+cw*i,on=i===index
      g+=box(x+4,34,cw-8,66,on)+text(x+cw/2,61,number(v),24,on?'accent':'ink','middle',700)
      g+=text(x+cw/2,87,4096+4*i,15,'muted','middle')
    })
    const rw=small?w-24:324
    loop.forEach((op,i)=>{
      const y=115+i*(small?33:38), fg=line===i?'accent':'ink'
      if(i===line)g+=box(12,y,rw,small?32:36,true)
      g+=text(22,y+(small?22:24),i===line?'▶':i+1,15,fg)
      g+=text(50,y+(small?22:24),op,17,fg,'start',line===i?740:500)
    })
    const left=small?12:355,top=small?291:115
    for(const [i,[name,desc,value,write]] of rows.entries()){
      const y=top+i*(small?34:38), on=write===line
      g+=box(left,y,w-left-12,small?31:35,on)
      g+=text(left+11,y+22,name,17,'teal','start',700)+text(left+73,y+22,desc,15,'muted')
      g+=text(w-24,y+23,(on?'写  ':'')+number(value),18,on?'accent':'ink','end',700)
    }
    g+=text(left,h-14,line<1?'等待 subs 更新零标志':('零标志 Z = '+Number(z)+'   ·   '+(z?'本轮后退出':'本轮后继续')),16,line===4?'accent':'ink')
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="第 ${index+1} 轮，${line<0?'进入循环':loop[line]}。部分和 ${s}">${g}</svg>`
  }
  function run(label,a){
    const steps=[],state={p:4096,n:a.length,v:null,s:0,z:null}
    function show(i,line,title,note){
      steps.push({title,note,html:draw(a,state,line,i,false),portrait:draw(a,state,line,i,true)})
    }
    show(0,-1,'从第一次取数前开始','循环外已把数组地址放进 x8，把长度放进 x9，把 w0 清零。上排每个数下面是它所在的地址。')
    for(let i=0;i<a.length;i++){
      const ptr=state.p,old=state.s
      state.v=a[(ptr-4096)/4]
      state.p+=4
      show(i,0,'从 '+ptr+' 取出 '+number(state.v),'先从旧地址取 4 字节交给 w10，再把 x8 加 4。'+(state.n===1?'新地址已在数组末尾之外，不再读取。':'下一个元素的地址是 '+state.p+'。'))
      state.n--;state.z=state.n===0
      show(i,1,'减去刚处理的这一项','剩余 '+state.n+' 项，零标志 Z 写成 '+Number(state.z)+'。接下来的 bic 和 add 都保留这个标志。')
      const raw=state.v
      state.v=raw & ~(raw>>31)
      show(i,2,'在 w10 里过滤负数',raw<0?'符号位为 1，算术右移 31 位得到全 1，bic 清掉全部位。w10 从 '+number(raw)+' 变成 0。':'符号位为 0，右移得到全 0。bic 保留原数 '+raw+'，仍写回 w10。')
      state.s+=state.v
      show(i,3,old+' + '+state.v+' = '+state.s,'先读 w10 和旧 w0，再把和写回 w0。w10 中的数已用完，下一轮可以覆盖。')
      show(i,4,state.z?'返回 '+state.s:'回到第一条指令',state.z?'Z 为 1，不跳转。接下来的 ret 把控制权交还调用者，w0 中的 '+state.s+' 就是返回值。':'Z 为 0，跳回循环开头。决定是否继续的是剩余次数，部分和为 '+state.s+' 不影响分支。')
    }
    if(state.p!==4096+4*a.length||state.s!==a.reduce((s,x)=>s+Math.max(x,0),0))throw Error('sumPositive trace')
    return {label,steps}
  }
  window.lessonDemo({title:'跟着五条汇编看寄存器',intro:'用随书 AArch64 汇编手算。▶ 标出这一步刚执行的指令，「写」标出写回位置。换一个开头为负数的数组，观察 w0 为零时还会不会继续。',
    cases:[run('主例 · 3、−2、0、5',[3,-2,0,5]),run('开头是负数',[-2,5]),run('没有正数',[-3,0,-1])]})
})()
