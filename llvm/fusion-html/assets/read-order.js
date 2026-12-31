// Compare two instruction schedules. The invalid load is only a proposed action.
;(()=>{
  const lab=document.querySelector('#read-order')
  const get=s=>lab.querySelector(s)
  const [left,right]=lab.querySelectorAll('.order-traces span')
  const samples={0:[],1:[7],4:[3,-2,0,5]}
  const prev=get('[data-order=prev]'),next=get('[data-order=next]')
  let frames=[],step=0
  function start(){
    const values=samples[get('input:checked').value],n=values.length
    let sum=0
    frames=[]
    function add(i,a,b,note,stop=false){frames.push({i,sum,a,b,note,stop})}
    add(0,'准备比较','准备读取','先猜一猜，两种次序能安全走完几轮？')
    for(const [i,v] of values.entries()){
      const load='从 '+(4096+4*i)+' 读出 '+v,check=i+' < '+n+' 成立'
      add(i,check,load,'甲刚确认下标合法。乙已用这个下标取值。')
      add(i,load,check,'两边都取得了 '+v+'。下一步会把它加进 sum 吗？')
      const old=sum
      if(v>0)sum+=v
      add(i+1,'下标加一','下标加一',(v>0?old+' + '+v+' = '+sum+'。':v+' 没有大于 0，和保持为 '+sum+'。')+'下一次还能读吗？')
    }
    const end=n?String(4096+4*n):'空指针'
    add(n,n+' < '+n+' 不成立，返回 '+sum,'停止！试图读取'+(n?'地址 ':'')+end,
      (n?end+' 是尾后地址，没有下一项。':'长度为零，空指针不能用来取值。')+'乙还没来得及检查。此处没有可填写的读数。',true)
    const tape=get('.order-tape')
    tape.replaceChildren()
    for(const [i,v] of [...values,n?'尾后':'NULL'].entries()){
      const cell=document.createElement('div'),label=document.createElement('small')
      label.textContent=n?4096+4*i:'无数组'
      cell.append(String(v),label)
      tape.append(cell)
    }
    show(0)
  }
  function show(index){
    step=index
    const f=frames[step],cells=get('.order-tape').children
    Array.from(cells).forEach((cell,i)=>cell.classList.toggle('current',i===f.i))
    get('.order-state').textContent='i = '+f.i+'　n = '+(cells.length-1)+'　sum = '+f.sum
    left.textContent=f.a
    right.textContent=f.b
    right.parentElement.classList.toggle('unsafe',f.stop)
    const status=get('[role=status]')
    status.textContent=(step+1)+' / '+frames.length+'　'+f.note
    status.setAttribute('aria-label',get('.order-state').textContent+'。甲，'+f.a+'。乙，'+f.b+'。'+status.textContent)
    prev.disabled=step===0
    next.disabled=f.stop
  }
  lab.addEventListener('change',start)
  prev.onclick=()=>show(step-1)
  next.onclick=()=>show(step+1)
  get('[data-order=reset]').onclick=()=>show(0)
  start()
  lab.hidden=false
})()
