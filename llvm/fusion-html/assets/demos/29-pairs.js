(() => {
  'use strict'
  const {step,text,box,arrow}=window.demoArt
  const unique=a=>[...new Set(a)].sort((x,y)=>x-y)
  const fmt=a=>'{ '+a.join(', ')+' }'
  function run(a,b,c,d){
    const steps=[],pairs=[[a,b],[c,d]],xs=unique([a,c]),ys=unique([b,d])
    const sums=unique(pairs.map(([x,y])=>x+y))
    const product=xs.flatMap((x,r)=>ys.map((y,j)=>({x,y,r,j,real:pairs.some(([u,v])=>x===u&&y===v)})))
    const extra=unique(product.map(({x,y})=>x+y)).filter(s=>!sums.includes(s))
    function record(title,note,n){
      const done=n===product.length
      const left=text(180,15,'先在各自路上把 x 和 y 相加',17)
        +pairs.map(([x,y],j)=>{
          const z=40+60*j
          return text(28,z+20,j?'乙':'甲',17)+box(55,z,58,40,x,n===j-2?'hot':'')
            +text(132,z+20,'+')+box(151,z,58,40,y,n===j-2?'hot':'')+arrow(210,z+20,258,z+20)
            +box(260,z,78,40,n<j-2?'？':x+y,n===j-2?'hot':'ok')
        }).join('')
        +text(180,177,'两条路实际可能的和',16,'muted')
        +box(48,199,264,40,n===-2?'再检查乙路':fmt(sums),'ok')
      const right=text(180,14,'把两个变量分开收集',17)
        +text(51,54,'x ＼ y',16,'muted')
        +ys.map((y,j)=>box(98+j*125,36,117,36,y,product[n]?.j===j?'hot':'')).join('')
        +xs.map((x,r)=>box(14,81+r*50,76,42,x,product[n]?.r===r?'hot':'')).join('')
        +product.map(({x,y,r,j,real},k)=>box(98+j*125,81+r*50,117,42,n<k?'·':(real?'✓ ':'＋ ')+x+'+'+y+'='+ (x+y),n<k?'dim':k===n?'hot':real?'ok':'dim',16)).join('')
        +text(180,198,'✓ 原有配对　 ＋ 补出的配对',16,'muted')
        +text(180,231,done?(extra.length?'额外的和 '+fmt(extra):'没有多出新的和'):n<0?'行列各自去重，再交叉取数':'已检查 '+(n+1)+' / '+product.length+' 种组合',17)
      steps.push(step(title,note,left,right))
    }
    record('先看甲路，和是 '+(a+b),'甲路把 '+a+' 给 x，'+b+' 给 y。这两个数来自同一条路，必须配着用。',-2)
    record('合并两份结果，得到 '+fmt(sums),'乙路得到 '+(c+d)+'。左图只合并结果。右图试着先把 x 和 y 各自收集起来，行列分开后，路径标签消失了。',-1)
    product.forEach(({x,y,real},k)=>record('试配 '+x+' 和 '+y+'，得到 '+(x+y),
      real?'在左边能找到这对数，保留这个和是必要的。':'各个数都出现过，却没有一条路同时送来这两个数。只记每个变量的可能值，就无法排除这格。',k))
    record(extra.length?'分开后多报 '+fmt(extra):'两种算法都得到 '+fmt(sums),
      extra.length?'先合并再算多出 '+extra.length+' 个和。重新排队只会重复同一张表。若想找回精度，就要保留配对，或在各条路上先算和。':'至少有一列变量在两条路上取相同值。每一种组合都能在原路上找到，这次分开也没有损失。',product.length)
    return {label:'('+a+', '+b+') 和 ('+c+', '+d+')',steps}
  }
  window.lessonDemo({
    title:'两条路能拼出几种和',intro:'甲、乙各送来一对数。按行取 x、按列取 y，看看交叉配对会不会让分析多报。',
    cases:[run(2,3,3,2),run(2,3,2,7),run(1,2,4,5)],
    custom:{prompt:'按甲路 x、y 和乙路 x、y 的次序输入四个 0～9 的数字，用空格分开。',initial:'4 1 0 5',run:value=>{
      const s=value.trim()
      if(!/^\d(?:\s+\d){3}$/.test(s))throw Error('请用空格隔开四个 0 到 9 的数字。')
      return run(...s.split(/\s+/).map(Number))
    }}
  })
})()
