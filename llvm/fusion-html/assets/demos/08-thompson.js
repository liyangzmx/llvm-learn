(() => {
  const {text,box,step,path,arrow,cells}=window.demoArt
  // The same edge list drives both the drawing and the final ε-closure simulation.
  function construct(label,input){
    const choice=label==='a|b',star=label==='a*',end=choice?5:3
    const xy=choice?[[24,128],[112,56],[244,56],[112,200],[244,200],[336,128]]:
      [[24,128],[124,128],[236,128],[336,128]]
    const steps=[],edges=[],placed=new Set()
    function frame(title,note,active=[],read=-1){
      const building=read<0
      let left=text(180,16,label,20,'teal'),right=text(180,16,building?'接线记录':'用刚才的图试跑',18,'teal')
      edges.forEach(([u,v,c],i)=>{
        const hot=building&&i===edges.length-1,col=hot?'accent':'muted'
        const [x,y]=xy[u],[X,Y]=xy[v]
        if(star&&v===1&&u===2){
          left+=path('M236 148V208H124V188',col)+arrow(124,188,124,148,col)+text(180,228,c,18,col)
        }else if(star&&u===0&&v===3){
          left+=path('M24 108V64H336V84',col)+arrow(336,84,336,108,col)+text(180,48,c,18,col)
        }else{
          const a=Math.atan2(Y-y,X-x),dx=20*Math.cos(a),dy=20*Math.sin(a)
          left+=arrow(x+dx,y+dy,X-dx,Y-dy,col)+text((x+X)/2,(y+Y)/2+(y===Y||Math.min(y,Y)<128?-20:20),c,18,col)
        }
        if(building)right+=box(40,36+36*i,280,30,u+'  ── '+c+' ──▶  '+v,hot?'hot':'',17)
      })
      xy.forEach(([x,y],i)=>{
        if(!placed.has(i)){
          left+='<circle cx="'+x+'" cy="'+y+'" r="18" fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="4 4"/>'+text(x,y,i,16,'muted')
          return
        }
        const on=active.includes(i)
        left+='<circle cx="'+x+'" cy="'+y+'" r="18" fill="var(--'+(on?'tint':'paper')+')" stroke="var(--'+(on?'accent':'ink')+')" stroke-width="'+(on?3:1.5)+'"/>'
        if(i===end)left+='<circle cx="'+x+'" cy="'+y+'" r="14" fill="none" stroke="var(--ink)"/>'
        left+=text(x,y,i,17,on?'accent':'ink')
      })
      if(!edges.length){
        right+=box(12,52,336,44,'虚线圈 · 等待接线','dim')+
          box(12,112,336,44,'实线圈 · 已连入片段','ok')+
          text(180,196,'入口 0　→　最终出口 '+end,18)
      }
      if(!building){
        right+=cells(28,52,304,40,input?[...input]:['空串'],input?read-1:-1,20)+
          text(180,128,'读完 '+read+' 个字符后，闭包为',17)+box(20,156,320,40,active.length?'{'+active.join(', ')+'}':'∅','ok')+
          text(180,228,read===input.length?(active.includes(end)?'到达双圈，接受':'没到双圈，拒绝'):'还要继续读',18,'accent')
      }
      steps.push(step(title,note,left,right))
    }
    function connect(u,v,c,why){
      edges.push([u,v,c]);placed.add(u);placed.add(v)
      frame('接上 '+u+' → '+v+' 的 '+c+' 边',why,[u,v])
    }
    frame('拆出 '+label+' 的片段','入口编号是 0，最终出口用双圈表示。每次接边时，先猜这条边是否要消耗输入。')
    if(choice){
      connect(1,2,'a','先做好上支，经过它必须吃掉一个 a。')
      connect(3,4,'b','下支单独做，必须吃掉一个 b。')
      connect(0,1,'ε','新入口免费走到上支。')
      connect(0,3,'ε','也能从入口选择下支，没有规定优先走哪条。')
      connect(2,5,'ε','上支走完，免费去新出口。')
      connect(4,5,'ε','下支也能汇入同一个出口。并不要求两支都走。')
    }else if(star){
      connect(1,2,'a','先把每一轮真正要做的事画出来。')
      connect(0,1,'ε','从新入口进入第一轮。')
      connect(2,3,'ε','做完一轮，可以离开。')
      connect(2,1,'ε','也可以回去，下一轮仍要读一个 a。')
      connect(0,3,'ε','如果没有这条直通边，空串会错误地被拒绝。')
    }else{
      connect(0,1,'a','左片段读一个 a。')
      connect(2,3,'b','右片段独立，读一个 b。')
      connect(1,2,'ε','把前片段出口连到后片段入口。走到这里可以直接准备读 b。')
    }
    function move(S,c){return edges.filter(([u,,v])=>S.has(u)&&v===c).map(([,v])=>v)}
    let current=new Set([0])
    for(let i=0;i<=input.length;i++){
      if(i)current=new Set(move(current,input[i-1]))
      for(const q of current)for(const t of move(new Set([q]),'ε'))current.add(t)
      frame(i?'读入 '+input[i-1]+'，再沿空边展开':'从 0 走遍空边','空边不占输入位置。每个点只加入一次。'+(i===input.length?'现在才检查是否能停在最终出口。':'即使已经能到出口，也要把给定的字符读完。'),[...current].sort(),i)
    }
    return {label:label+' 读 '+(input||'ε'),steps}
  }
  window.lessonDemo({title:'Thompson 构造，一条边一条边接',intro:'先造片段，再沿新图读输入。比较星号的回边和直通边，对照一次读完和还剩一个字符的情形。',
    cases:[construct('ab','ab'),construct('a|b','b'),construct('a*',''),construct('a*','aa'),construct('a|b','ab')]})
})()
