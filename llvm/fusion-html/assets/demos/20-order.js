(() => {
  'use strict'
  const {step, text, box, arrow, path, cells} = window.demoArt
  const show = n => n<0 ? '('+n+')' : String(n)
  function run(label, initial, next, right) {
    const steps = []
    let y = initial, saved, value, sum
    function frame(title, note, stage) {
      const tone = n => n===stage ? 'hot' : n<stage ? 'ok' : 'dim'
      const left = text(180,17,'按从左到右的顺序求值',17,'teal') +
        path('M164 81V97H70') + arrow(70,97,70,114) +
        path('M196 81V97H251') + arrow(251,97,251,114) +
        path('M235 156V175H168') + arrow(168,175,168,195) +
        path('M268 156V175H300') + arrow(300,175,300,195) +
        box(120,39,120,42,sum===undefined?'+':'+  得 '+sum,tone(4)) +
        box(10,114,120,42,saved===undefined?'读 y':'t = '+saved,tone(1)) +
        box(178,114,146,42,value===undefined?'ESEQ':'交出 '+value,tone(3)) +
        box(98,195,140,44,'y ← '+next,tone(2)) + box(250,195,100,44,right,tone(3))
      let output = '等两个操作数都就绪'
      if (stage===4) output = show(saved)+' + '+show(value)+' = '+sum
      if (stage===5) output = '误用新值得 '+(y+value)+'，正确值 '+sum
      const rightPanel = text(180,17,'按执行顺序展开',17,'teal') +
        ['t ← y','y ← '+next,'u ← '+right,'结果 ← t + u'].map((line,i)=>
          box(8+176*(i%2),39+53*Math.floor(i/2),168,43,line,tone(i+1))).join('') +
        cells(8,150,344,36,['y','t','u'],-1,16) +
        cells(8,191,344,34,[y,saved??'·',value??'·'],[0,1,0,2,-1,0][stage]) + text(180,242,output,17,'teal')
      steps.push(step(title,note,left,rightPanel))
    }
    frame('先约定谁在前','这里使用规定先左后右的教学用中间表示。ESEQ 先做写入动作，再给出右叶子的值。若把写入提到整个加法前，会改掉谁的输入？',0)
    saved = y
    frame('先保存左边的数 '+saved,'最先读到 y = '+saved+'。建立新临时量 t 留住这份数，即使后面再写 y，也不会改掉 t。',1)
    y = next
    frame('右子树把 y 改写为 '+y,'这是 ESEQ 的语句部分。只改写 y，右边到底要把哪个值交给加法，还要看后一项。',2)
    value = right
    frame('右边提供 '+value,'读 ESEQ 的第二项，把它命名为 u。u 和 y 来自不同的操作，即使数值相等也要分开看。',3)
    sum = saved + value
    frame('把两个保存的数相加','现在使用 t 和 u。'+show(saved)+' + '+show(value)+' = '+sum+'。执行结束时 y 仍为 '+y+'。',4)
    frame('保留顺序得 '+sum+'，先写再读得 '+(y+value),
      '若先写 y 再读左边，算的是 '+show(y)+' + '+show(value)+'。'+
        (saved===y?'两次结果碰巧相同。把写入值改成另一个数再试。':'两次结果相差 '+Math.abs(y-saved)+'，正好等于本次改写的幅度。'),5)
    return {label,steps}
  }
  window.lessonDemo({
    title:'把写入提到加法前，得数还一样吗？',
    intro:'顺着 y + ESEQ(y ← 新值, 右值) 走一遍。让左右两边共用同一个 y，看看哪个数需要事先保存。',
    cases:[run('写入更大的数',3,10,4),run('改成负数',5,-2,8),run('新旧值恰好相同',6,6,-1)],
    custom:{
      prompt:'用空格分隔三个整数，依次为 y 的初值、新值和右边交出的值。每个数在 −99 至 99 之间。',
      initial:'8 2 -3',
      run:s=>{
        const m = /^(-?\d{1,2})\s+(-?\d{1,2})\s+(-?\d{1,2})$/.exec(s.trim())
        if (!m) throw Error('请输入三个 −99 至 99 之间的整数，例如 8 2 -3。')
        return run(s,+m[1],+m[2],+m[3])
      }
    }
  })
})()
