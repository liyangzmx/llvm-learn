(() => {
  'use strict'
  const {step,text,box,cells,arrow,path}=window.demoArt
  function scan(source){
    if(!/^[_/]{1,7}[a-z]$/.test(source))throw Error('用 1 至 7 个下划线或斜杠表示空白，末尾再写一个小写字母，如 __/x。')
    const input=[...source],steps=[],n=input.length
    const shown=input.map(c=>c==='_'?'␣':c==='/'?'↵':c)
    let line=1,column=1,offset=0
    function draw(title,note,state,back=false){
      const pitch=344/n,x=10+offset*pitch
      const tape=text(180,17,'␣ 空格　↵ 换行',17,'teal')+
        cells(10,62,340,44,shown,input.map((_,i)=>i<offset?'ok':i===offset?'hot':'dim'),20)+
        arrow(x,143,x,110,'accent')+
        text(180,164,'箭头在下一字符前　偏移 '+offset,17)+
        cells(8,197,344,46,['行 '+line,'列 '+column],-1)
      const phase=state===22?0:state===23?1:2
      const label=back?'退回 '+input[n-1]:state===24?'多读 1 格':state===23?'空白段内':'准备读取'
      const chart=text(180,18,'空白规则的三个状态',17,'teal')+
        path('M163 106C114 30 246 30 197 106',phase===1?'accent':'muted')+arrow(202,97,197,106)+
        text(180,41,'空白',14)+arrow(77,125,148,125)+text(112,104,'空白',15)+
        arrow(212,125,283,125)+text(247,104,'其他',15)+
        [22,23,24].map((s,i)=>box(13+i*135,106,64,38,s,s===state?'hot':'')).join('')+
        text(180,179,'24 要回退一个字符',16,'muted')+box(36,203,288,40,label,back?'ok':'hot')
      steps.push(step(title,note,tape,chart))
    }
    draw('先标出下一次读取的位置','偏移从 0 开始，行和列从 1 开始。图中的斜杠代表一次换行，换行后从下一行第 1 列继续。',22)
    for(const c of input){
      offset++
      if(c==='/'){line++;column=1}else column++
      if(c==='_'||c==='/')draw(offset===1?'进入状态 23':'沿 23 的自环继续',c==='/'?'刚读过换行符。偏移加 1，行号也加 1，列号回到 1。':'刚读过一个空格，偏移和列号各加 1。这里还不知道空白段有多长。',23)
      else draw('多读到 '+c+'，进入 24','这个字符说明空白段结束了。当前游标已经越过它，若直接开始找词就会漏掉这个字母。',24)
    }
    offset--;column--
    draw('回退后，'+input.at(-1)+' 在第 '+line+' 行第 '+column+' 列','末尾字母留给下一次识别。恢复游标的同时也要恢复列号，本轮净消耗 '+offset+' 个空白字符。',24,true)
    return {label:shown.join(''),steps}
  }
  window.lessonDemo({title:'跳过空白后，游标停在哪一列',intro:'用 _ 模拟空格，用 / 模拟换行。让扫描器多看一个字母，再把它交还给下一次识别。',
    cases:['__x','_/__a','//b'].map(scan),custom:{prompt:'用 1 至 7 个 _ 或 / 表示空白，末尾加一个小写字母。',initial:'__/_y',run:scan}})
})()
