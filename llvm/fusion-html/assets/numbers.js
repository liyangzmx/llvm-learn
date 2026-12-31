// Ordered keys, without constant folding or cancellation of inverse operations.
window.stepLab('numbers',[
  ['中间改动',[['inc','a = a + 1'],['same','保持原样'],['copy','a = b'],['back','先加 1 再减 1']]],
  ['输入',[['2','a = 2，b = 3'],['3','a = 3，b = 3']]]
],(edit,x)=>{
  const vars={a:1,b:2},table=[['输入 a',+x],['输入 b',3]],frames=[],history=[]
  const board=()=>`<div class="bench-strip"><span>名字或常量 → 当前值号</span><b>${Object.entries(vars).map(([k,v])=>k+' → '+v).join('　')}</b></div>
    <div class="bench-grid" style="--cols:2">${table.map(([key,value],i)=>`<div class="bench-cell" ${history.at(-1)?.id===i+1?'data-now':''}><b>号 ${i+1} · 数 ${value}</b><small>${key}</small></div>`).join('')}</div>
    <div class="bench-strip">${history.map(({stmt,id})=>`<span>${stmt} → 号 ${id}</span>`).join('')}</div>`
  function assign(name,stmt,key,value,copy){
    const old=copy||table.findIndex(r=>r[0]===key)+1
    const next=table.length+1,answer=old||next
    frames.push({board:board(),ask:stmt+'　应当领哪个号？',answer,
      choices:[...table.map(([k,num],i)=>[i+1,'号 '+(i+1),num===value?'本轮算出的数相等。要复用还得对照键，或找到直接复制的来源。':'这个号代表 '+k+'，本轮数值为 '+num+'。']),[next,'新号 '+next,'已有可用的号。直接复制沿用源号，其他情况查完整的键。']],
      explain:copy?'直接复制只改变名字的指向。':`查找 ${key}。运算都用 int，括号里写值号。这里只按键查找，不做代数化简。`,
      hint:copy?'从上方读出 b 的当前号。':'查找完全相同的条目。常量 1 也要单独登记一次。'})
    if(!old)table.push([key,value])
    if(name)vars[name]=answer
    history.push({stmt,id:answer})
  }
  function binary(dest,l,op,r){
    const a=vars[l],b=vars[r],m=table[a-1][1],n=table[b-1][1]
    const symbol={add:'+',sub:'−',mul:'×'}[op]
    assign(dest,`${dest} = ${l} ${symbol} ${r}`,`${op}(${a},${b})`,op==='add'?m+n:op==='sub'?m-n:m*n)
  }
  binary('u','a','add','b')
  if(edit==='copy')assign('a','a = b',null,3,vars.b)
  if(edit==='inc'||edit==='back'){
    assign('1','登记常量 1','常量 1',1)
    binary('a','a','add','1')
    if(edit==='back')binary('a','a','sub','1')
  }
  binary('v','a','add','b')
  binary('z','u','mul','v')
  const number=k=>table[vars[k]-1][1]
  frames.push({board:board(),ask:`z = ${number('u')} × ${number('v')} = ${number('z')}`,
    explain:vars.u===vars.v?'u 和 v 使用同一个加法结果。试着在两次加法之间改写 a。':
      number('u')===number('v')?'u 和 v 在这里数值相等，查到的号仍然不同。不同的号只说明这种查表办法没能证明相等。':'u 仍保留改写前的结果。若用 u 替代 v，连乘积也会改变。'})
  return frames
})
