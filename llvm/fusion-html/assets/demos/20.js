(() => {
  'use strict'
  const {step,text,box,cells} = window.demoArt
  const ops = {
    '+': {name:'add', calc:(a,b)=>a+b},
    '−': {name:'sub', calc:(a,b)=>a-b},
    '×': {name:'mul', calc:(a,b)=>a*b}
  }
  function run(label,op,mode,edit=false) {
    const steps = [], ids = {a:1,b:2}, dict = new Map()
    // Keep the source execution independent of the proposed numbering policy.
    const source = {a:7,b:3}, rows = []
    const code = [['u','a',op,'b'], ...(edit ? [['a','a','+','b']] : []),
      ['v','b',op,'a'], ['z','u','×','v']]
    const policy = {ordered:'保留操作数次序',safe:'加法按值号升序',unsafe:'错例 · 减法也排序'}[mode]
    function intern(key,value) {
      if (!dict.has(key)) {
        rows.push({key,value})
        dict.set(key,rows.length)
      }
      return dict.get(key)
    }
    function record(line,title,note,key,focus,assigned) {
      let left = text(180,16,policy,18,'teal')
      code.forEach(([out,a,s,b],i)=>{
        left += box(8,36+i*40,344,36,`${out} = ${a} ${s} ${b}`,line === i ? 'hot' : i < line ? 'ok' : '')
      })
      const names = ['a','b','u','v','z']
      left += cells(8,204,344,40,names.map(n=>n+'→'+(ids[n] ?? '·')),
        names.map(n=>assigned === n ? 'hot' : ids[n] ? 'ok' : 'dim'),17)
      let right = text(36,16,'号',16,'muted') + text(152,16,'来历',16,'muted') + text(300,16,'试算',16,'muted')
      rows.forEach(({key,value},j)=>{
        const y = 32+j*28
        if (focus === j+1) right += box(8,y,344,28,'','hot')
        const tone = focus === j+1 ? 'accent' : 'ink'
        right += text(36,y+14,j+1,18,tone)+text(152,y+14,key,18,tone)+text(300,y+14,value,18,tone)
      })
      right += box(8,204,344,40,key,'ok')
      steps.push(step(title,note,left,right))
    }
    intern('输入 a',source.a)
    intern('输入 b',source.b)
    record(-1,'先给输入编号','a 指向 1 号，b 指向 2 号。试算值只用来验算，查表时比较运算和两个值号。','输入 a = 7，b = 3')
    for (const [line,[out,a,s,b]] of code.entries()) {
      const {name,calc} = ops[s]
      const pair = [ids[a],ids[b]]
      const raw = `${name}(${pair})`
      if (mode === 'unsafe' || (mode === 'safe' && s === '+')) pair.sort((x,y)=>x-y)
      const key = `${name}(${pair})`, hit = dict.get(key)
      const target = calc(source[a],source[b])
      const note = raw === key ? `取 ${a} 的 ${ids[a]} 号和 ${b} 的 ${ids[b]} 号，先不改 ${out} 的绑定。`
        : s === '−' ? '故意交换减法的两个操作数，查找键碰巧和第一次相同。被减数与减数能互换吗？'
          : '两项都是本例中稳定的普通整数，加法满足交换律。统一按值号排序后再查表。'
      record(line,'先查 '+key,note, raw === key ? '查找 '+key : raw+' → '+key,hit)
      const v = calc(rows[ids[a]-1].value,rows[ids[b]-1].value)
      const id = intern(key,v)
      ids[out] = id
      source[out] = target
      const got = rows[id-1].value
      const check = `原式 ${out} = ${target}　表中 ${out} = ${got}`
      const why = target !== got
        ? `结果分歧！原式给出 ${target}，错误共享却让 ${out} 拿到 ${got}。`+
          (out === 'z' ? '乘法把前面减法的错误传了下来。' : '减法必须保留顺序。')
        : hit ? '键完全相同，直接指向已有值号。表内无需增加一行。'
          : out === 'a' ? '名字 a 改指新号，旧的 1 号仍然保留。下一次加法将用到新的 a。'
          : out === 'v' && s === '+' && !edit ? '这次结果也是 10，但有序键不同。当前规则没能识别这次共享机会。'
          : `创建 ${id} 号，${out} 指向它。用本次输入核对，计算结果为 ${target}。`
      record(line,`${hit ? '沿用' : '新建'} ${id} 号，${out} = ${got}`,why,check,id,out)
    }
    return {label,steps}
  }
  window.lessonDemo({
    title:'交换操作数，字典还能认出它吗？',
    intro:'左边的箭头从名字指向当前值号，右边按值号保留来历。先比较两种加法查找规则，再把同一招用到减法上试试。',
    cases:[run('保留原序','+','ordered'),run('加法排序','+','safe'),run('中间改 a','+','safe',true),
      run('有序减法','−','safe'),run('错排减法','−','unsafe')]
  })
})()
