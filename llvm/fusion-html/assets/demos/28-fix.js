(() => {
  'use strict'
  const {step,text,box,arrow,cells}=window.demoArt
  function run(rule){
    const f=[...rule].map(Number),steps=[],seen=[0]
    const m=f.findIndex((v,x)=>v<=x)
    function record(title,note,n,now=-1){
      const left=text(180,13,'输入 x',16)+cells(12,32,336,36,[0,1,2,3,4],now)
        +text(180,185,'输出 F(x)',16)+cells(12,130,336,36,[0,1,2,3,4],f[now])
        +f.map((v,i)=>i===now?'':arrow(44+68*i,70,44+68*v,129)).join('')
        +(now>=0?arrow(44+68*now,70,44+68*f[now],129,'accent'):'')
        +text(180,232,now>=0?'代入 '+now+'，得到 '+f[now]:'从左到右读输入，输出不会变小',16,'muted')
      const right=text(180,14,'哪些 x 能让 F(x) ≤ x ？',17)
        +cells(12,36,336,35,[0,1,2,3,4],n<5?n:-1)
        +cells(12,81,336,36,f.map((v,x)=>x>n?'·':v+(v>x?' > ':v<x?' < ':' = ')+x),
          f.map((v,x)=>x>n?'dim':x===n?'hot':v<=x?'ok':''),16)
        +text(180,140,'合格集合 P = { '+f.flatMap((v,x)=>x<=n&&v<=x?[x]:[]).join(', ')+' }',17)
        +text(180,178,n<5?'逐个检验候选':'从底 0 开始迭代',16,'muted')
        +(n<5?box(36,201,288,36,f[n]<=n?'✓ 保留 '+n:'× 排除 '+n,'hot'):
          seen.map((v,j)=>box(7+j*60,201,42,36,v,j===seen.length-1?'hot':'')+(j?arrow(j*60-10,219,j*60+6,219):'')).join(''))
      steps.push(step(title,note,left,right))
    }
    f.forEach((v,x)=>record('检验 '+x+'，输出 '+v,
      v>x?'输出超过了输入，这个候选还挡不住下一轮的增长。':
      v<x?'这个数能覆盖下一轮的输出，但输出更小，直接代入还会变。':'输入和输出相等，找到了一个不动点。继续检查其他候选，看看 P 里是否还有别的数。',x,x))
    record('P 中最小的数是 '+m,'五个数排成一条链。P 中最小的数也是 P 的最大下界。现在用另一种办法检查它，从 0 开始反复把输出送回输入。',5)
    for(;;){
      const x=seen[seen.length-1],v=f[x]
      seen.push(v)
      if(x===v){
        record('最小不动点为 '+v,'再次得到 '+v+'。它和 P 的最小元素相同。单调性保证这条从底出发的轨迹不会越过任何不动点，而五个候选至多让它严格上升四次。',5,x)
        break
      }
      record('从 '+x+' 升到 '+v,'从上排的 '+x+' 顺着粗箭头找到下排的 '+v+'。接着把它当作输入，检查下一轮能否再次得到它。',5,x)
    }
    return {label:'F = '+rule,steps}
  }
  window.lessonDemo({
    title:'从两头找最小不动点',intro:'给 0 到 4 各指定一个输出。先筛出所有输出不超过输入的数，再从 0 出发，亲自核对两种办法何时相遇。',
    cases:[run('11111'),run('12334'),run('00123')],
    custom:{prompt:'依次输入 F(0) 到 F(4) 的五个数字，每个在 0～4 之间，从左到右不能变小。',initial:'12344',run:value=>{
      const s=value.trim()
      if(!/^[0-4]{5}$/.test(s))throw Error('请连续写五个数字，只用 0 到 4。')
      if([...s].some((v,i)=>i>0&&v<s[i-1]))throw Error('后一个输出不能小于前一个，否则函数不单调。')
      return run(s)
    }}
  })
})()
