(() => {
  'use strict'
  const {step, text, box, arrow} = window.demoArt
  const show=n=>n<0?'('+n+')':String(n)
  function run(label,a,b,order,x) {
    const steps=[], log=[]
    const code=(env,v)=>env.n-v
    const closures={A:{code,env:{n:a}},B:{code,env:{n:b}}}
    let current=x
    function frame(title,note,selected) {
      let left=text(180,17,'两份闭包　同一个入口',17,'teal') +
        box(72,40,216,44,'h(env, x) = env.n − x','ok',17)
      for(const [k,name] of ['A','B'].entries()) {
        const cx=91+178*k, color=selected===name?'accent':'muted', tone=selected===name?'hot':''
        left+=arrow(cx,120,cx,84,color) + box(cx-74,120,148,44,name+' 的入口 h',tone) +
          arrow(cx,164,cx,197,color) + box(cx-74,197,148,45,'n = '+closures[name].env.n,tone)
      }
      let right=text(180,17,'输入 '+x+'　从左往右调用',17,'teal')
      for(let j=0;j<order.length;j++) {
        const y=39+49*j, line=log[j]
        const tone=line?j===log.length-1&&!selected?'hot':'ok':j===log.length&&selected?'hot':'dim'
        right+=box(8,y,52,40,order[j],tone)+box(68,y,284,40,line||'等待调用',tone,17)
      }
      right+=text(180,229,'当前值 '+current,18,'teal')
      steps.push(step(title,note,left,right))
    }
    frame('先把自由变量写进参数表','创建两个函数，都用 h(x) = n − x 这段代码，各自留住创建时的 n。改写以后，h 接收一个显式环境参数 env，从 env.n 取回这份数。')
    for(const name of order) {
      const {env,code:entry}=closures[name], previous=current
      frame('取 '+name+' 的环境，n = '+env.n,'从第 '+(log.length+1)+' 个函数实参里同时取出入口和环境。此次传进去的 x 是 '+previous+'。先猜一下返回值的正负。',name)
      current=entry(env,previous)
      const line=show(env.n)+' − '+show(previous)+' = '+current
      log.push(line)
      frame(name+' 返回 '+current,line+'。'+(log.length===order.length?'最后一次调用结束。':'把这个结果当下一次的 x。保存 n 的环境本身没有改动。'))
    }
    const reversed=[...order].reverse().reduce((v,k)=>closures[k].code(closures[k].env,v),x)
    frame(order+' 得 '+current+'，倒序得 '+reversed,
      '用同一初值倒过来调用，得到 '+reversed+'。'+
      (reversed===current?'本次两个结果相同。试试先后调用两个捕获不同 n 的闭包，比较 AB 与 BA。':'两个闭包的代码相同，绑定的 n 不同，交换顺序会改变结果。'))
    return {label,steps}
  }
  window.lessonDemo({
    title:'入口相同，交换两份闭包会怎样？',
    intro:'把捕获的 n 显式传给 h，计算 n 减去当前值。把前一次结果送入下一次，试试连续用同一份环境和中途切换环境。',
    cases:[run('同一个闭包用两次',5,2,'AA',3),run('先 A 后 B',5,2,'AB',3),run('先 B 后 A',5,2,'BA',3)],
    custom:{
      prompt:'依次输入 A 捕获的整数、B 捕获的整数、2～3 个 A 或 B 组成的调用顺序和初值，空格分开。每个整数在 −99 至 99 之间。',
      initial:'8 3 AB -2',
      run:s=>{
        const m=/^(-?\d{1,2})\s+(-?\d{1,2})\s+([AB]{2,3})\s+(-?\d{1,2})$/.exec(s.trim())
        if(!m) throw Error('例如 8 3 AB -2 表示从 −2 开始，先用 A 再用 B。')
        return run(s,+m[1],+m[2],m[3],+m[4])
      }
    }
  })
})()
