(() => {
  'use strict'
  const {step,text,box,path,arrow}=window.demoArt
  function run(source){
    const fields=source.split(/[,，]/).map(x=>x.trim())
    if(fields.length!==3||fields.slice(0,2).some(x=>!/^-?\d(?:\.[05])?$/.test(x))||!/^-?\d{1,2}$/.test(fields[2]))
      throw Error('请按 2,1.5,60 的顺序输入。前两个数为 −9.5 到 9.5 的整数或半整数，最后一个为 −99 到 99 的整数。')
    const [s,r,k]=fields.map(Number),f=n=>n.toFixed(1),steps=[]
    // All products and sums are exact multiples of 1/2 in this exercise.
    const product=r*k,total=s+product
    function tree(i){
      const cast=i===1
      const node=(x,y,value,hot)=>box(x-53,y-17,106,34,value,hot?'hot':'',17)
      let svg=text(180,16,'p = s + r × '+(k<0?'('+k+')':k),19,'teal')
      if(i<4){
        svg+=path('M157 72V88H66V101 M203 72V88H231V101')
        svg+=node(66,118,'s 浮点',false)
        if(i<3){
          svg+=path('M210 135V149H151V162 M252 135V149H297V162')
          svg+=node(151,179,'r 浮点',false)+node(297,179,cast?'转浮点':i===2?f(k):k+' 整数',i<=2)
          if(cast)svg+=arrow(297,196,297,215)+node(297,232,k+' 整数',false)
        }
        svg+=node(231,118,i===3?f(product):'×',i===3)
      }
      svg+=node(180,55,i===4?f(total):'+',i===4)
      if(i===4)svg+=arrow(180,72,180,140)+box(56,140,248,52,'p = '+f(total),'ok',21)
      return svg
    }
    function panel(i){
      const rows=['s = '+f(s)+'，r = '+f(r),'整数 '+k+' → 浮点 '+f(k),'k = '+f(k),f(r)+' × '+f(k)+' = '+f(product),f(s)+' + '+f(product)+' = '+f(total)]
      return text(180,17,'本次核对的数据',18,'teal')+rows.map((v,j)=>box(8,42+j*43,344,36,j<=i?v:'',i===j?'hot':j>i?'dim':'',17)).join('')
    }
    const explain=[
      ['先看乘法的两个孩子','这里 s、r、p 是浮点变量，乘数是整数常量。输入的 s 和 r 只用于运行时验算。'],
      ['插入转换节点','乘法需要匹配的操作数类型，先把右边的整数转为浮点数。'],
      ['在编译时算掉转换','常量 '+k+' 在本例中能精确转换成 '+f(k)+'。把这个值放回树里，执行时就少做一次转换。'],
      ['运行时先得到乘积 '+f(product),'现在代入 r，沿乘法节点向上回送结果。s 还在左侧等着。'],
      ['最后写入 p = '+f(total),'加法接收 s 与刚得到的乘积。本例限制输入为小整数或半整数，所以每一步都能用二进制浮点数精确表示。']
    ]
    explain.forEach(([t,n],i)=>steps.push(step(t,n,tree(i),panel(i))))
    return {label:fields.join('，'),steps}
  }
  window.lessonDemo({title:'在类型树上插入一次转换',intro:'固定表达式 p=s+r×k。k 代表写进源码的整数常量，s 和 r 是本次运行的输入。换几个数，跟踪乘法的右孩子。',
    cases:['2,1.5,60','-1,0.5,-3','6,2,0'].map(run),custom:{prompt:'输入 s,r,k。前两项取 −9.5 到 9.5 的整数或半整数，k 为 −99 到 99 的整数。',initial:'1.5,2,4',run}})
})()
