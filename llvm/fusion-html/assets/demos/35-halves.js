(() => {
  'use strict'
  const {step,text,box,cells,path}=window.demoArt
  const hex=n=>n.toString(16).padStart(2,'0').toUpperCase()
  const bits=n=>[...n.toString(2).padStart(8,'0')]
  function run(r,s,k){
    const steps=[],low=r&15,mask=(1<<k)-1,delta=(r^low)&mask
    function record(title,note,n){
      function machine(short){
        const complete=n>=2&&!short
        const x=complete?low:r,y=n?low:s
        const row=(name,v,j)=>{
          const top=j?117:57,write=n===1&&j===1||n===2&&j===0&&!short
          const tones=bits(v).map((_,i)=>n===3?(j||i<8-k?'dim':delta & (128>>i)?'hot':'ok'):
            write?i<4?'hot':'ok':n===1&&!j&&i>=4||n===2&&!short&&j&&i>=4?'hot':'')
          return text(38,top+18,name+' '+hex(v),17)+cells(76,top,276,36,bits(v),tones,17)
        }
        const start=76+(8-k)*35
        return text(180,15,short?'试删第二条':'执行两次复制',18)
          +text(143,40,'高四位',15,'muted')+text(284,40,'低四位',15,'muted')
          +row('R',x,0)+row('S',y,1)
          +(n===3?path('M'+start+' 96v7H352v-7','accent',2.5):'')
          +text(180,179,['起始值（十六进制）','取 R 的低四位，写 S',short?'跳过写 R':'取 S 的低四位，写 R','读取 R 的低 '+k+' 位'][n],16,'muted')
          +box(36,203,288,38,n===3?'读到 '+bits(x).slice(-k).join('')+' = '+(x&mask):
            n===1?'S ← 0'+hex(low)[1]:n===2?(short?'R 保持 ':'R ← ')+hex(x):'R = '+hex(r)+'　S = '+hex(s),n===3&&!delta?'ok':'hot')
      }
      steps.push(step(title,note,machine(false),machine(true)))
    }
    record('先确定将来要读几位','寄存器各有八位，左边是最高位。每次复制只取来源低四位，把目标高四位清零。最后只读 R 的低 '+k+' 位，没有其他可见效果。',0)
    record('两边都把 S 改为 '+hex(low),'S 原先的 '+hex(s)+' 被整个覆盖。R 只提供低半格，S 的高四位由机器补零。',1)
    record('对照 R 的两个整字节','第二次复制又取回相同的低半格。执行它会把 R 的高四位清零，跳过就会保留原来的高四位。',2)
    record(delta?'读出 '+(low&mask)+' 和 '+(r&mask)+'，不能删':'都读出 '+(r&mask)+'，本例相同',
      delta?'下划线只圈住将来会读的位，粗框标出其中不同的位。一次可见的差异就能推翻无条件删除。':
      k<=4?'读到的位全部来自原 R 的低半格。在这个读法下，对任意输入都能删掉第二次复制。':
      '被读到的高位恰好全是零。换一个 R 就可能不同。试把它改为 FF，检查能否推广到任意输入。',3)
    return {label:'R '+hex(r)+'　S '+hex(s)+'　读 '+k+' 位',steps}
  }
  window.lessonDemo({
    title:'删掉第二次复制，高位还一样吗',intro:'两台教学机并排执行。给 R、S 换初值，再改变读者需要的位数，检查最后一次清零是否有用。',
    cases:[run(0xA5,0x3C,8),run(0xA5,0x3C,4),run(0x05,0xFF,8)],
    custom:{prompt:'输入 R、S 两个两位十六进制数，再填要读的低位数 1～8。用空格分开。',initial:'B7 20 5',run:value=>{
      const m=/^([0-9a-f]{2})\s+([0-9a-f]{2})\s+([1-8])$/i.exec(value.trim())
      if(!m)throw Error('请按 B7 20 5 的格式输入，位数只能为 1 到 8。')
      return run(parseInt(m[1],16),parseInt(m[2],16),+m[3])
    }}
  })
})()
