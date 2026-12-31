(() => {
  'use strict'
  const {step,text,box,cells,arrow,path}=window.demoArt
  // A binding names a cell. Two bindings need not allocate two cells.
  function run(label,mode){
    const byName=mode==='name',distinct=mode==='two'
    const slots=distinct?['甲','乙']:['甲'],ledger=[],saved=new Map()
    const names=mode==='one'||byName?['t','t']:['t','u']
    const steps=[],sums=[0,0]
    let runs=0
    function record(title,note,current=-1,total=null){
      let graph=text(180,20,'twice('+names[0]+') + twice('+names[1]+')',21,'ink','middle',700)
      for(const side of [0,1]){
        const x=88+184*side
        const active=current>=0&&Math.floor(current/2)===side
        graph+=box(x-74,48,148,38,names[side]+' + '+names[side],active?'hot':'',19)
        const end=distinct?x:side?212:148
        const color=active?'accent':'muted'
        if(distinct)graph+=arrow(x,88,x,132,color)
        else{
          const dx=side?-8:8
          graph+=path('M'+x+' 88 V96 q0 8 '+dx+' 8 H'+(end-dx)+' q'+dx+' 0 '+dx+' 8',color)
          graph+=arrow(end,112,end,132,color)
        }
      }
      for(const [i,key] of slots.entries()){
        const x=distinct?88+184*i:180
        const value=byName?'每次都求值':saved.has(key)?'已存 '+saved.get(key):'待计算'
        graph+=box(x-78,136,156,48,byName?value:key+'　'+value,ledger[current]?.id===key?'hot':saved.has(key)?'ok':'dim',17)
      }
      graph+=text(180,222,byName?'传递表达式，不存结果':'实际创建 '+slots.length+' 个延迟单元',17,'muted')
      let trace=text(8,18,'从左到右请求',17,'teal','start',670)+text(352,18,'计算 '+runs+' 次',18,'ink','end',670)
      for(let k=0;k<4;k++){
        const entry=ledger[k],y=40+38*k
        const event=entry?(byName?'计算':entry.id+(entry.cached?' 取旧值':' 算后存入')):'待请求'
        trace+=box(8,y,344,32,'',k===current?'hot':entry?'':'dim')
        trace+=text(24,y+16,(k<2?'左':'右')+' · 第 '+(k%2+1)+' 项',16,'ink','start')
        trace+=text(212,y+16,event,16,entry?.cached?'teal':'ink')
        trace+=text(332,y+16,entry?entry.value:'·',17,'ink','end')
      }
      if(total==null)trace+=cells(8,204,344,42,['左侧 '+sums[0],'右侧 '+sums[1]],Math.floor(current/2))
      else trace+=box(8,204,344,42,sums.join(' + ')+' = '+total,'ok',20)
      steps.push(step(title,note,graph,trace))
    }
    record('先看两边传进去的是什么',byName?'按名传递，每次读参数都展开同一份纯计算。这里不把第一次的值存下来。':distinct?'t、u 分开绑定，分别建立甲、乙。虽然两段计算的写法一样，我们约定它们没有被合并。':mode==='alias'?'u 直接指向 t 的单元甲。沿两条线回去，名字不同，终点却相同。':'t 只绑定一次，按需计算。两次调用 twice 都要用两次参数。先猜一猜，四次取数会算几次？')
    for(let k=0;k<4;k++){
      const side=Math.floor(k/2),id=slots[distinct?side:0],cached=saved.has(id)
      if(!cached)runs++
      const value=cached?saved.get(id):8
      if(!byName)saved.set(id,value)
      sums[side]+=value
      ledger.push({id,cached,value})
      const reason=byName?'按名不保留先前的结果，这一次要执行表达式。':cached?'沿引用找到'+id+'，里面已经存着 8，可以直接取出。':id+' 还没有结果，执行一次纯计算，得到 8 并存回原处。'
      record('第 '+(k+1)+' 次索取，'+(cached?'取现成的值':'执行计算'),reason+(side?'右':'左')+'边目前得到 '+sums[side]+'。',k)
    }
    const total=sums[0]+sums[1]
    if(total!==32||runs!==(byName?4:slots.length))throw Error('evaluation count')
    record('结果 '+total+'，实际计算 '+runs+' 次','左右两份 twice 都得到 16。改变绑定关系，再观察第三次索取。只有走回已保存结果的同一单元，才可省掉这次计算。',-1,total)
    return {label,steps}
  }
  window.lessonDemo({title:'四次请求会执行几次计算',intro:'每次纯计算都返回 8。twice(x) 求 x + x。比较按需共享、分开绑定和按名求值，跟着箭头寻找结果的保存位置。',
    cases:[run('共用 t','one'),run('分别绑定','two'),run('u 指向 t','alias'),run('按名','name')]})
})()
