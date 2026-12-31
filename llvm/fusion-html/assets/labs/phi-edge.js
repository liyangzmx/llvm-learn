window.paperLab('phi-edge',[
  ['数组',[['main','3, −2, 0, 5'],['zero','0, −2'],['pair','5, 3'],['empty','空数组']]]
],({strip,graph,row,ask,end},key)=>{
  const a={main:[3,-2,0,5],zero:[0,-2],pair:[5,3],empty:[]}[key]
  let sum=0
  const values=[]
  for(let i=0;i<=a.length;i++){
    const src=i?'L':'E'
    const head=graph({[src]:'+',H:'?'},null,src+'H')+strip('已走 '+i+' 轮','n = '+a.length)
    ask(head,'H 同时选择哪组输入？',src,[['E','0 和 0'],['L','next 和 carry']],
      '前驱是 '+src+'。两个 φ 要同时按照这次的来路取值。','E 只在初始化时进入 H，L 送来上一轮留下的两个结果。')
    if(i===a.length)break
    const v=a[i],p=v>0,from=p?'P':'T'
    const board=graph({L:'?',T:'+',...(p?{P:'+'}:{})},null,from+'L')+
      row('i = '+i+'　s = '+sum,'v = '+v)
    ask(board,'L 的 carry 应当取谁？',from,[['T','沿 T 取 s'],['P','沿 P 取 added']],
      'T 只在 v 大于 0 时去 P。','只有真正执行过 P，才取得到这轮的 added。')
    if(p)sum+=v
    values.push(sum)
  }
  end(graph({X:'*'},null,'HX')+strip('各轮 carry　'+(values.join(' → ')||'无')),
    '返回 '+sum+'。','进入 H 共 '+(a.length+1)+' 次，进入 L 共 '+a.length+' 次。退出时不会再读数组。')
})
