// Two alternating blocks and a separate spelling accumulator for one C-style identifier.
(() => {
  const {text,box,cells,step}=window.demoArt
  function scan(source){
    if(!/^[A-Za-z_][A-Za-z_0-9]*[=(+;)]?$/.test(source)||source.length>16)
      throw Error('请输入 1～16 个字符。名字由英文字母、数字、下划线组成，首位不能是数字，末尾可另接一个 ( ) = + 或 ;。')
    const steps=[],banks=['',''],starts=[-1,-1]
    let i=0,name=''
    function save(title,note,status){
      let left=text(180,20,'每次最多读入四个字符',18,'muted')
      banks.forEach((buf,b)=>{
        const y=48+b*96
        left+=text(16,y+16,b?'B':'A',20,'teal')+cells(40,y,312,40,[...buf.padEnd(4,'·')],i<starts[b]+buf.length?i-starts[b]:-1,20)
        if(buf)for(let j=0;j<buf.length;j++)left+=text(78+j*79,y+60,starts[b]+j,16,'muted')
      })
      const right=text(180,20,'已经复制的词素',18,'muted')+box(4,48,352,52,name||'空','ok',19)+
        cells(16,124,328,44,['起点 0','游标 '+i],1,18)+text(180,208,status,18,'accent')
      steps.push(step(title,note,left,right))
    }
    while(i<source.length){
      if(i%4===0){
        const b=(i/4)%2,old=banks[b]
        banks[b]=source.slice(i,i+4);starts[b]=i
        save('装入缓冲区 '+(b?'B':'A'),old?'这一批覆盖了 '+old+'。先前确认的字符已有独立副本，所以词素的开头还在。':'装入一批不消耗字符。下方数字标记源文件偏移，点号表示空位。','当前批次从 '+i+' 开始')
      }
      const c=source[i]
      if(!/[A-Za-z_0-9]/.test(c)){
        save('保留分隔符 '+c,'向前看见 '+c+'，名字到此结束。下一次扫描从偏移 '+i+' 开始，仍能读到它。','交出词素，未取走 '+c)
        return {label:source,steps}
      }
      name+=c;i++
      save('复制 '+c+'，游标移到 '+i,'已确认区间 [0, '+i+')。'+(i%4===0?'批末并不表示词素结束，要继续请求数据。':'再看下一格，判断它是否仍属于名字。'),i%4===0?'本批读完，等待补充':'已收下 '+name.length+' 个字符')
    }
    save('确认输入结束','底层再也没有字符可交付。交出完整词素，再查它是否是关键字，无须另加空格。','交出词素，下一项为 EOF')
    return {label:source,steps}
  }
  window.lessonDemo({title:'双缓冲区怎样接住跨界的名字',intro:'让游标一次走一格。第三批覆盖 A 时，检查 sumP 是否还在。也可以改名字，试试恰好填满一批的情形。',
    cases:['sumPositive(','abc=','four','_n27x+'].map(scan),
    custom:{prompt:'输入一个名字，可带分隔符，合计最多 16 个字符。',initial:'index12;',run:scan}})
})()
