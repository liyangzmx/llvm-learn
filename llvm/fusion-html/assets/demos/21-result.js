(() => {
  'use strict'
  const {step, text, box, path, arrow, cells} = window.demoArt
  function run(label, a, b, result) {
    const steps = []
    let branch, count=0, temp=0, returned
    function frame(title,note,stage) {
      const active = lane => branch===lane ? 'hot' : 'dim'
      let left = text(180,17,'条件跳转 CJUMP',17,'teal') +
        box(83,39,194,43,a+' < '+b+' ?',stage<2?'hot':'ok')
      for (const lane of [true,false]) {
        const x = lane ? 90 : 270, join = lane ? 157 : 203
        const color = branch===lane ? 'accent' : 'muted'
        left += path('M'+join+' 82V101H'+x,color) + arrow(x,101,x,128,color) +
          text(x+(lane?-31:31),107,lane?'真':'假',16,color) +
          box(x-78,128,156,46,lane?'EXP · f()':'t ← f()',active(lane)) +
          path('M'+x+' 174V193H'+join,color) + arrow(join,193,join,209,color)
      }
      left += box(106,209,148,40,'汇合处',stage===4?'hot':'')
      const right = text(180,17,'观察调用留下的痕迹',17,'teal') +
        cells(8,39,344,42,['调用次数','返回值','t'], -1,17) +
        cells(8,90,344,48,[count,returned??'·',temp],[stage===2?'hot':'',stage===2?'hot':'',stage===3&&!branch?'hot':'']) +
        box(8,162,344,43,['等待选择分支',branch?'真路只要动作':'假路还要保存结果','执行 f()，计数加一',branch?'丢掉返回值':'把返回值送到 t','两路只走了一条'][stage],'ok') +
        text(180,231,stage===4?'最终 t = '+temp:'f() 约定返回 '+result,18,'teal')
      steps.push(step(title,note,left,right))
    }
    frame('先算条件，暂不调用','计数器和临时量 t 都从 0 开始。虽然图上两边都写着 f()，要等比较结束才知道会执行哪一处。',0)
    branch = a<b
    frame(branch?'真出口去 EXP':'假出口去 MOVE',a+' < '+b+' 为'+(branch?'真。EXP 会求出表达式的值，但没有接收它的目的地。':'假。MOVE 要把右边的值送到左边。相等也走这条路。'),1)
    function f() { count++; return result }
    returned = f()
    frame('执行一次 f()','先把计数器从 0 加到 '+count+'，再取得返回值 '+returned+'。即使外层用不上这个数，也不能随手删掉改变计数的调用。',2)
    if (!branch) temp = returned
    returned = undefined
    frame(branch?'放弃返回值，保留调用痕迹':'给 t 赋值 '+temp,
      branch?'返回值不再需要，t 一直没有被写入。':'从返回位置取走 '+result+' 存进 t。'+(temp===0?'虽然新旧值都是零，这次赋值仍然发生了。':''),3)
    frame('调用 '+count+' 次，t = '+temp,'两条边汇到同一个后继。'+
      (branch?'如果删掉 EXP，调用次数会错误地变成 0。':'如果从开始就把两处 f() 都执行一遍，调用次数会错误地变成 2。'),4)
    return {label,steps}
  }
  window.lessonDemo({
    title:'两条分支都有调用，会执行几次？',
    intro:'若 a 小于 b，调用 f() 后放弃结果，否则把返回值写到 t。每调用一次，计数器就加一。用不同的比较结果检验控制流。',
    cases:[run('严格小于',1,2,9),run('相等',2,2,9),run('返回零',4,-1,0)],
    custom:{
      prompt:'输入 a、b 和 f() 的返回值，用空格隔开。每个数都是 −99 至 99 之间的整数。',
      initial:'7 3 -5',
      run:s=>{
        const m = /^(-?\d{1,2})\s+(-?\d{1,2})\s+(-?\d{1,2})$/.exec(s.trim())
        if (!m) throw Error('请输入三个 −99 至 99 之间的整数，例如 7 3 -5。')
        return run(s,+m[1],+m[2],+m[3])
      }
    }
  })
})()
