(() => {
  'use strict'
  const {step,text,cells,box}=window.demoArt
  function run(start,len){
    const steps=[],buf=Array.from({length:8},(_,i)=>(i+1)*10)
    const end=start+len,overlap=Math.max(0,Math.min(end,4)-start)
    const old=[],now=[],source=[]
    function record(title,note,at=-1,final=false){
      let left=text(180,16,'同一数组中的字节偏移',18,'teal')
        +cells(8,36,344,36,buf.map((_,i)=>i),at,17)
        +cells(8,76,344,40,buf,at,17)
      left+=text(180,144,'两次读 [0, 4)　　中间写 ['+start+', '+end+')',16)
      const range=(first,last,s,y)=>box(8+first*43.5,y,(last-first)*43.5-4,32,s,s==='写'?'hot':'ok',16)
      left+=range(0,4,'读',168)+range(start,end,'写',208)
      let right=text(180,16,'只比较读出的四个字节',18,'teal')
      const row=(name,y,a)=>{
        const shown=Array.from({length:4},(_,i)=>a[i]??'·')
        const tones=shown.map((v,i)=>v==='·'?'dim':name!=='旧数'&&source[i]==='新'?'hot':'')
        return text(32,y+20,name,17)+cells(68,y,284,40,shown,tones,17)
      }
      right+=row('旧数',44,old)+row('新读',92,now)+row('来源',140,source)
      right+=box(12,204,336,40,final?'重叠 '+overlap+' 字节　'+(overlap?'旧数不可整份复用':'旧数可整份复用'):
        '哪些位置最后由这次写入提供？',final?overlap?'hot':'ok':'dim',17)
      steps.push(step(title,note,left,right))
    }
    record('标出一次读和一次写','两次读取的范围一致。中间写入的起点是 '+start+'，共写 '+len+' 项。先猜两条横框有几列重叠。')
    old.push(...buf.slice(0,4))
    record('先抄出前四个字节','第一次读到 '+old.join('、')+'。抄出的副本不会随着数组改写而改变。')
    for(let i=0;i<len;i++){
      const k=start+i,prior=buf[k]
      buf[k]=90+i
      record('写偏移 '+k+'，'+prior+' 换成 '+buf[k],k<4?
        '偏移 '+k+' 也会被第二次读取。这个位置最后一次写入的来源变了。':
        '偏移 '+k+' 在待读范围之外，不会改变接下来要抄出的四个字节。',k)
    }
    for(let k=0;k<4;k++){
      const fresh=k>=start&&k<end
      now.push(buf[k]);source.push(fresh?'新':'旧')
      record('重读偏移 '+k+'，取得 '+buf[k],fresh?
        '这一格已被刚才的写覆盖，原来抄下的 '+old[k]+' 已经不能代替它。':
        '这个位置没有被中间那次写入碰到，可以从旧副本拿到相同的 '+old[k]+'。',k)
    }
    record('拼回四字节结果','第二次读到 '+now.join('、')+'。'+(!overlap?(start===4?'两个区间只在端点相接，没有共同字节。':'写入起点已经越过读区间的右端，读写之间还隔着 '+(start-4)+' 个字节。'):
      overlap===4?'四格全部来自新写入。':start===0?'即便起址一样，短写入也没有覆盖后面 '+(4-overlap)+' 格。':'只拿旧副本或只拿最近写入的整组数都不对。'),-1,true)
    return {label:'写 ['+start+', '+end+')',steps}
  }
  window.lessonDemo({
    title:'逐字节追查最后一次写入',
    intro:'把读指针固定在偏移 0。改变写指针的位置和写入长度，观察再次读取时每个字节的来源。只访问字节数组。',
    custom:{
      prompt:'输入写入起点和长度，用空格分隔。下标为 0 到 7，至少写一个字节。',initial:'1 5',
      run:s=>{
        const parts=/^([0-7])[ ,，]+([1-8])$/.exec(s)
        if(!parts)throw Error('请填写起点与长度，例如 1 5。')
        const start=Number(parts[1]),len=Number(parts[2])
        if(start+len>8)throw Error('末次写入越界，从这里最多写 '+(8-start)+' 个字节。')
        return run(start,len)
      }
    },
    cases:[run(2,4),run(4,4),run(0,4),run(0,2)]
  })
})()
