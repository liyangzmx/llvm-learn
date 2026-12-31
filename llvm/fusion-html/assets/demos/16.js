(() => {
  'use strict'
  const {step, text, box, arrow, cells} = window.demoArt
  function run(nums, wrong = false) {
    const steps = [], ins = [], outs = [], work = [], n = nums.length
    const src = nums.join('−')
    const row = i => 64 + i * 60
    function record(i, back, title, note) {
      const offset = back ? -1 : 2*i
      let left = cells(12,8,336,36,[...src], offset,20)
      left += text(180,68,wrong ? '错例 · 回程才做减法' : '进入尾部前就做减法',18,'teal')
      for (let j=0;j<n;j++) {
        const y = 88+j*48
        left += box(12,y,84,40,'R'+j,j === i ? 'hot' : '')
          + box(104,y,244,40,work[j] || '等待进入', j === i ? 'hot' : work[j] ? 'ok' : 'dim',18)
      }
      let right = text(68,20,'带入 in ↓',18,'teal') + text(292,20,'交回 out ↑',18,'teal')
      for (let j=0;j<n;j++) {
        const y = row(j)
        if (j > 0) {
          right += arrow(68,y-40,68,y-20, !back && i === j ? 'accent' : 'muted')
            + arrow(292,y-20,292,y-40, back && i === j-1 ? 'accent' : 'muted')
        }
        if (j === n-1) right += arrow(120,y,240,y,i === j && back ? 'accent' : 'muted')
        else right += text(180,y,src.slice(2*j+1),18,'muted')
        right += box(16,y-20,104,40,ins[j] ?? '·',!back && j === i ? 'hot' : ins[j] != null ? 'ok' : 'dim',20)
          + box(240,y-20,104,40,outs[j] ?? '·',back && j === i ? 'hot' : outs[j] != null ? 'ok' : 'dim',20)
      }
      right += text(180,236, back && !i ? `E.val = ${outs[0]}` : back ? '回程 · 由深到浅' : '去程 · 由浅到深',20,'accent')
      steps.push(step(title,note,left,right))
    }
    for (let i=0;i<n;i++) {
      const value = i === 0 || wrong ? nums[i] : ins[i-1]-nums[i]
      ins.push(value)
      work[i] = i === 0 || wrong ? '带入 '+value : `${ins[i-1]} − ${nums[i]} = ${value}`
      record(i,false,`R${i}.in = ${value}`, i === 0
        ? `读完第一项 ${value}，余下的 ${src.slice(1)} 交给 R0。先把起始值传进去。`
        : wrong ? '故意不先扣除，只带入新读到的数。之前的减法全留到返回时再做。'
          : `刚读到 −${nums[i]}。从上一层带入的 ${ins[i-1]} 扣掉 ${nums[i]}，将新累计值交到下一层。`)
    }
    const expected = nums.reduce((a,b)=>a-b)
    for (let i=n-1;i>=0;i--) {
      const empty = i === n-1
      outs[i] = empty ? ins[i] : wrong ? ins[i]-outs[i+1] : outs[i+1]
      work[i] = empty ? 'ε，原值交回' : wrong ? `${ins[i]} − ${outs[i+1]} = ${outs[i]}` : '直接交回 '+outs[i]
      record(i,true,`R${i}.out = ${outs[i]}`,empty
        ? '已经没有输入。空产生式只把本层的 in 交给 out，方向从向下传入转为向上返回。'
        : wrong ? i === 0
          ? `算成了 ${nums[0]} − (${nums[1]} − ${nums[2]}) = ${outs[0]}。按规定的左结合应得到 ${expected}，减号的分组已经变了。`
          : '先做了靠右的那次减法。想一想，最左边的减号将拿哪个值当作右操作数？'
        : `R${i+1} 已经处理完剩余输入，本层直接转交 ${outs[i]}。再减一次就会重复扣除。`)
    }
    return {label:src+(wrong ? '（错例）' : ''),steps}
  }
  window.lessonDemo({
    title:'减法在递归的哪一程发生？',
    intro:'沿着 in 往下走，遇到空尾部再沿 out 向上返回。切换错例，找出第一次传错数的地方。',
    cases:[run([9,5,2]),run([9,5,2],true),run([3,7,2])],
    custom:{
      prompt:'输入三项连减式，每项是 0～9 的一位数。看看结果在哪一层变成负数。',
      initial:'5-3-8',
      run:s=>{
        const expr = s.replace(/[−－]/g,'-').replace(/\s/g,'')
        if (!/^\d-\d-\d$/.test(expr)) throw Error('请用减号连接三个一位数，例如 5-3-8。')
        return run(expr.split('-').map(Number))
      }
    }
  })
})()
