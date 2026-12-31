(() => {
  'use strict'
  const {step,text,box,arrow,cells}=window.demoArt
  function run(x,init){
    const steps=[],first=init?{name:'d1',value:x+1}:{name:'d0',value:null}
    const last={name:init?'d2':'d1',value:init?7:x+1}
    const val=d=>d.value===null?'未写':String(d.value)
    const paths=[first,last]
    const ids=[...new Set(paths.map(d=>d.name))]
    const both=paths.every(d=>d.value!==null),seven=paths.every(d=>d.value===7)
    const display=stage=>{
      const active=stage===1?'skip':stage===2?'write':stage>=3?'join':'entry'
      const tone=pos=>active===pos?'hot':''
      let left=box(52,8,256,40,init?'d1　t = '+x+' + 1':'d0　尚未写过 t',tone('entry'))
        +arrow(120,52,88,92)+arrow(240,52,272,92)
        +text(48,72,'c = 0',16,'muted')+text(312,72,'c ≠ 0',16,'muted')
        +box(8,96,160,44,'原样通过',tone('skip'))+box(192,96,160,44,last.name+'　t = '+last.value,tone('write'))
        +arrow(88,144,120,196)+arrow(272,144,240,196)
        +box(52,200,256,44,'U　return t + 1',tone('join'))
      let right=text(180,20,'到达 U 时的最后一次写入',18,'teal')
        +cells(12,40,336,36,['来路','记录','t 的值'],-1,16)
      paths.forEach((d,i)=>{
        const known=stage>i
        right+=cells(12,80+40*i,336,36,[i?'真路':'假路',known?d.name:'…',known?val(d):'…'],
          [stage===i+1?'hot':'',stage===3?'hot':'',stage===4?'hot':''])
      })
      right+=text(180,180,stage>=3?'来源并集　{'+ids.join(', ')+'}':'每条路各留最后一张记录')
      right+=box(12,204,336,40,stage<4?'两条路都能保证 t = 7 吗？':
        !both?'有一条路没写过 t':seven?'两路都得到 7':'无法保证都得到 7',stage<4?'dim':seven?'ok':'hot',17)
      return [left,right]
    }
    const add=(title,note)=>steps.push(step(title,note,...display(steps.length)))
    add('先看分支前的格子',init?'已知 x = '+x+'，第一条赋值 d1 写下 '+first.value+'。c 的真假还不知道。':
      '暂时去掉入口赋值。d0 记录「尚未写过」，不代表数字 0。')
    add('让 c 为零',init?'假路跳过赋值，U 读到 d1 写下的 '+first.value+'。':'假路不写 t。走到 U 必须先停下，这里读取未初始化的自动变量会有未定义行为。')
    add('回到分支，改走真路','真路写下 '+last.value+'。这次写入覆盖了 '+first.name+' 的记录，到达 U 时只带 '+last.name+'。')
    add('合并可能来源','两张记录取并集。'+(init?'就算两路得到同一个数，两条赋值仍有不同编号。':'保留 d0，才能看出假路缺少一次赋值。'))
    add('逐路核对保证条件',!both?'在这段程序里，确认每条路都写过 t 比推测它等于多少更早。':
      seven?'对本例固定输入 x = 6，两路都返回 8。若 x 也未知，这份证明就不能照用。':
      '假路返回 '+(first.value+1)+'，真路返回 8。把 t 一律换成 7 会改变假路的答案。')
    return {label:init?'x = '+x:'缺入口赋值',steps}
  }
  window.lessonDemo({
    title:'合并定义，还是合并数值',
    intro:'固定 x，分别沿 c 的真假两条路填写记录。把 x 从 3 改到 6，再看看哪些格子变了。',
    custom:{
      prompt:'给 x 一个 0 到 99 的整数，保留分支前的赋值',initial:'9',
      run:s=>{
        if(!/^[0-9]{1,2}$/.test(s))throw Error('请输入 0 到 99 的整数。')
        return run(Number(s),true)
      }
    },
    cases:[run(3,true),run(6,true),run(6,false)]
  })
})()
