(() => {
  'use strict'
  const {step,text,box,cells}=window.demoArt
  // Three evaluations of the same input. Never use a JavaScript infinity to stand for C division by zero.
  function run(label,values,d,conditional){
    const steps=[],n=values.length
    const versions=['原程序','直接外提','先查 n']
    const states=versions.map(()=>({sum:0,count:0,cut:null,failed:false}))
    function divide(state){
      state.count++
      if(d===0)state.failed=true
      else state.cut=Math.trunc(100/d)
    }
    function record(title,note,phase,index=-1,active=[]){
      let left=text(180,20,'n = '+n+'　　d = '+d+'　　阈值 100 / d',18,'teal')
      left+=n?cells(12,48,336,40,values,index):box(12,48,336,40,'数组为空','dim')
      const order=conditional?['取 a[i]','正数？','做除法','过阈值才累加']:['做除法','取 a[i]','正数？','过阈值才累加']
      left+=text(180,120,'原循环体的顺序',16,'muted')
      order.forEach((s,i)=>{
        left+=box(12+(i%2)*172,144+Math.floor(i/2)*48,164,40,(i+1)+'  '+s,phase===i?'hot':'',16)
      })
      let right=cells(8,12,344,36,['版本','尝试除法','阈值','和'],-1,16)
      states.forEach((s,i)=>{
        const display=[versions[i],s.count,s.failed?'除零':s.cut??'·',s.failed?'停':s.sum]
        const tone=s.failed?'hot':active.includes(i)?'ok':''
        right+=cells(8,56+44*i,344,40,display,[tone,'',tone,''],16)
      })
      right+=text(180,208,'先查 n：仅 n > 0 时提前算',17)
      right+=text(180,236,'停：原本可返回的路径出现除零',16,'muted')
      steps.push(step(title,note,left,right))
    }
    record('先判断阈值会不会变','100 和 d 都不随轮次变化。'+(conditional?
      '这次把原除法放在正数判断里面，只有遇到正数才需要商。':'原程序只要进入循环体就先除一次。'))
    divide(states[1])
    record('第一个改法，直接提到循环前',states[1].failed?
      '尚未判断循环是否执行，就试图用零作除数。此版本到这里停止，不再填写返回值。':'一次除法得到 '+states[1].cut+'，以后每一轮都能读取这份结果。',-1,-1,[1])
    if(n>0)divide(states[2])
    record('第二个改法，先查 n',n===0?'长度为零，绕开除法，直接返回累加初值。':states[2].failed?
      '这次长度为正，却仍然除零。接着看原程序是否一定也会执行这条除法。':'长度为正，先算出阈值 '+states[2].cut+'，再开始循环。',-1,-1,[2])
    if(n===0)record('原程序连一轮也没有执行','循环测试 i < n 第一次就是假，原程序没有读取数组，也没有执行除法。')
    values.forEach((v,i)=>{
      if(!conditional||v>0)divide(states[0])
      const add=[]
      states.forEach((state,j)=>{
        if(!state.failed&&v>0&&v>state.cut){state.sum+=v;add.push(j)}
      })
      record('第 '+(i+1)+' 轮，读到 '+v,conditional&&v<=0?
        '正数判断不成立，原程序跳过除法，没有累加。':
        '原程序本轮计算一次阈值 '+states[0].cut+'。'+(add.length?'本项为正且超过阈值，累加到 '+states[0].sum+'。':'本项没有通过筛选，累加和不变。'),
        conditional&&v<=0?1:3,i,add)
    })
    record('对照返回值与除法次数',states[2].failed?
      '原程序始终没遇到正数，可以返回 0。提前除法的两个改法都错了。只有确定确实需要这个商时，才能开始求值。':
      states[1].failed?'原程序和先查 n 的版本都返回 0，直接外提却引入除零。这一个输入就足以否定直接外提。':
      '三种版本都返回 '+states[0].sum+'。除法从 '+states[0].count+' 次降到一次。切到零轮案例，检查改法对其他输入是否安全。')
    return {label,steps}
  }
  window.lessonDemo({
    title:'省下几次除法，又在哪条路多做了一次',
    intro:'每轮只累加超过阈值的正数。比较原循环、无条件外提和先查长度再外提。第三例把原除法藏进正数判断。',
    cases:[run('三轮',[3,7,6],20,false),run('零轮',[],0,false),run('全非正',[-2,0,-1],0,true)]
  })
})()
