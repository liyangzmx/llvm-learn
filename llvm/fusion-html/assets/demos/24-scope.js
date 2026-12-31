(() => {
  'use strict'
  const {step, text, box, arrow, path} = window.demoArt
  function run(label, captured, caller, arg) {
    const steps=[], stack=['main']
    let env, closure, answer
    function frame(title,note,stage) {
      let left = text(180,17,'调用栈　顶部是当前函数',17,'teal')
      stack.forEach((name,i)=>{
        const y=183-68*i, active=i===stack.length-1
        left += box(37,y,286,49,name,active?'hot':'')
        if(i) left += arrow(180,y+49,180,y+68)
      })
      const gone = stage>1
      if (stack.length<3) left += text(180,65,gone?'add 栈帧已退出':'准备从 add 返回',17,'muted')
      let right = text(180,17,'堆环境的两条访问路径',17,'teal')
      right += box(8,51,148,46,gone?'帧已失效':'add 的 EP',gone?'dim':'')
      if (!gone) right += arrow(156,74,197,74)
      else right += path('M156 74H169','muted',2,'4 3') + text(180,74,'×',21,'muted')
      right += box(197,51,155,46,'n = '+env.n,stage===0||stage>=4?'hot':'ok')
      if (closure) {
        const color = stage>=4?'accent':'muted'
        right += box(8,149,148,48,'入口 h','ok') +
          box(161,149,191,48,'捕获的环境地址',stage===1||stage===4?'hot':'ok') +
          arrow(275,149,275,97,color) + text(75,125,'闭包',17,'muted')
      }
      right += text(180,232,answer===undefined?'h(x) = x + n':'从闭包读 n，得到 '+answer,18,'teal')
      steps.push(step(title,note,left,right))
    }
    stack.push('add　n = '+captured)
    env = {n:captured}
    frame('为这次 add 留下 n','把 n 放入独立的堆环境，先从 add 栈帧内的环境指针 EP 找它。稍后返回的函数 h 定义在 add 中，它会用到这一份 n。',0)
    closure = {entry:(p,x)=>x+p.n, env}
    frame('给 h 配上环境地址','闭包把代码入口和这次调用的环境地址装在一起。现在栈帧和闭包都能通向同一份 n。',1)
    stack.pop()
    frame('只撤掉 add 的栈帧','main 接到了闭包。帧里的 EP 已经消失，闭包仍指向堆环境。若当初只把 n 留在栈帧里，现在就没有有效的存储位置了。',2)
    stack.push('调用者　n = '+caller)
    frame('调用者也有一个 n','main 把闭包传给另一个函数。这个调用者有自己的 n = '+caller+'，但它没有改写闭包的环境地址。接下来让它调用 h('+arg+')。',3)
    stack.push('h　x = '+arg)
    frame('从闭包取回 n = '+closure.env.n,'栈上的箭头告诉我们返回到哪里。要找自由变量 n，使用调用 h 时传入的捕获环境。两条路径可能通向完全不同的函数。',4)
    answer = closure.entry(closure.env,arg)
    stack.pop()
    frame('h 返回 '+answer,'实参 '+arg+' 加上捕获的 '+captured+' 得 '+answer+'。'+
      (captured===caller?'两个 n 刚好相等。只改第二个输入，再试一次就能看出查找路径的区别。':'若误取调用者的 n，就会得到 '+(arg+caller)+'。'),5)
    return {label,steps}
  }
  window.lessonDemo({
    title:'创建者已经返回，调用者能换掉捕获的 n 吗？',
    intro:'让 add 交出一个 h(x) = x + n，再让另一个也有 n 的函数调用 h。跟着栈帧的进出，找出返回地址和环境地址各自的作用。',
    cases:[run('调用者有同名变量',5,10,3),run('捕获一个负数',-4,6,9),run('两个 n 恰巧相同',7,7,-2)],
    custom:{
      prompt:'输入创建者的 n、调用者的 n 和传给 h 的 x。用空格隔开，均为 −99 至 99 之间的整数。',
      initial:'11 -1 4',
      run:s=>{
        const m = /^(-?\d{1,2})\s+(-?\d{1,2})\s+(-?\d{1,2})$/.exec(s.trim())
        if (!m) throw Error('请输入三个 −99 至 99 之间的整数，例如 11 -1 4。')
        return run(s,+m[1],+m[2],+m[3])
      }
    }
  })
})()
