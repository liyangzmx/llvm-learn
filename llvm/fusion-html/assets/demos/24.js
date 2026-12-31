(() => {
  'use strict'
  const {step,text,box,path,arrow} = window.demoArt
  function run(label,mode,order = 'bab') {
    const calls = [...order].map(name=>name === 'a' ? 0 : 1)
    const local = mode === 'local', separate = mode === 'split'
    // x and y belong to the caller. A local parameter v expires on return.
    const first = {name:local ? 'v' : 'x',value:0,alive:true}
    const slots = [first], closures = [], log = [], steps = []
    let returned = false
    function record(title,note,action,active = -1) {
      let left = text(76,20,'闭包 · 代码',18,'muted') + text(288,20,'环境 · 计数',18,'muted')
      const pos = i => 76 + i*84
      for (const [i,env] of closures.entries()) {
        const y = pos(i), dest = pos(slots.indexOf(env))
        const color = active === i ? 'accent' : 'muted'
        const attach = dest + (env === first && !separate ? i ? 12 : -12 : 0)
        if (env.alive) {
          left += path(`M144 ${y} H184 V${attach}`,color) + arrow(184,attach,224,attach,color)
        } else {
          left += path(`M144 ${y} H164`,'muted',2,'4 4')+text(184,y,'×',24,'accent')
        }
      }
      for (const [i,name] of ['a','b'].entries()) {
        const env = closures[i], y = pos(i)
        const tone = active === i ? 'hot' : env?.alive ? 'ok' : 'dim'
        left += box(8,y-28,136,56,env ? name+' · inc' : name+' · 待建',tone)
      }
      for (const [i,slot] of slots.entries()) {
        const value = slot.name + (slot.alive ? ' = '+slot.value : ' 已失效')
        left += box(224,pos(i)-28,128,56,value,
          !slot.alive ? 'dim' : closures[active] === slot ? 'hot' : 'ok')
      }
      left += text(180,228,returned ? '创建函数已经返回' : '创建函数仍在执行',18,'teal')
      let right = box(8,4,344,44,action,'hot') + text(180,72,'inc 先加一，再交回新值',17,'muted')
      for (const [j,key] of calls.entries()) {
        const y = 96+52*j
        const tone = log.length === j+1 ? 'hot' : log[j] ? 'ok' : 'dim'
        right += box(8,y,76,44,key ? 'b()' : 'a()',tone)
          + box(92,y,260,44,log[j] || (!first.alive && log.length ? '不会执行' : '等待调用'),tone)
      }
      steps.push(step(title,note,left,right))
    }
    record('准备一格计数',local ? '这次用的是创建函数的按值参数 v。它有自己的存储位置，函数执行期间可以用。'
      : '调用者准备 x，初值为 0。约定这格存储一直保留到所有调用结束。',local ? '参数 v = 0' : '调用者传入 &x')
    closures.push(first)
    record('把代码和环境配成 a',`inc 知道如何递增。环境指针告诉它该改哪一格，这里指向 ${first.name}。`,`a = { inc, &${first.name} }`,0)
    if (separate) slots.push({...first,name:'y'})
    closures.push(slots.at(-1))
    record(separate ? '先复制整数，再让 b 指向副本' : '把整个闭包复制给 b', separate
      ? '调用者还准备了 y。先把 x 的 0 复制给 y，然后让 b 使用 y 的地址。两格初值相等，但地址不同。'
      : `复制了函数地址和环境地址。现在 a、b 都指向同一格 ${first.name}。复制地址不会增加一个计数器。`,
      separate ? 'y = x，b = { inc, &y }' : 'b = a',1)
    returned = true
    first.alive = !local
    record('把两个闭包交回调用者',local
      ? '创建函数返回，参数 v 的生存期结束。两个环境都失效了，不能通过复制指针保住 v。'
      : '创建函数的临时变量结束了。闭包里复制出去的指针指向调用者的对象，这些对象仍然活着。',
      local ? 'v 的生存期结束' : '调用者的存储仍有效')
    for (const key of calls) {
      const env = closures[key], call = key ? 'b()' : 'a()'
      if (!env.alive) {
        log.push('停止 · 无有效环境')
        record('不能安全调用 '+call,'不要尝试从失效的环境读取整数。即使旧位置的字节看起来还是 0，也不能推断会返回 1。','× 计数格已失效',key)
        break
      }
      const before = env.value
      env.value++
      log.push(`${env.name} 由 ${before} 变 ${env.value}，返回 ${env.value}`)
      const other = closures[1-key]
      record(call+' 返回 '+env.value, `沿环境指针找到 ${env.name}，把 ${before} 改成 ${env.value}。` +
        (other === env ? '另一个闭包也会看到这次更新。' : `另一格 ${other.name} 独立，仍是 ${other.value}。`),
        `inc(&${env.name})　${before} + 1 = ${env.value}`,key)
    }
    return {label,steps}
  }
  window.lessonDemo({
    title:'复制闭包，会多出一个计数器吗？',
    intro:'让创建函数交回两个闭包 a、b。先按 b、a、b 的次序调用，比较复制地址、另存整数和误用临时参数的区别，再自选调用顺序。',
    cases:[run('复制闭包','share'),run('另存一份整数','split'),run('临时参数失效','local')],
    custom:{
      prompt:'先写计数格数量，1 表示共享，2 表示各用一格。再用三个字母 a 或 b 指定调用顺序。',
      initial:'2 aab',
      run:s=>{
        const m = /^([12])\s*([ab]{3})$/.exec(s)
        if (!m) throw Error('例如 2 aab 表示两格独立，先调用两次 a，再调用一次 b。')
        return run(s,m[1] === '1' ? 'share' : 'split',m[2])
      }
    }
  })
})()
