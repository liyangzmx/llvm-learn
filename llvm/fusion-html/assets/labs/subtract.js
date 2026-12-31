window.paperLab('subtract',[
  ['表达式',[['952','9 − 5 − 2'],['833','8 − 3 − 3'],['900','9 − 0 − 0']]]
],({strip,row,cells,quiz,end},digits)=>{
  const [a,b,c]=[...digits].map(Number)
  const board=strip('E → T R','R → − T R 或 ε')+cells([a,'−',b,'−',c])
  quiz(board,'第一个 T 读完，局部变量先保存什么？',a,[0,b,a].filter((v,i,all)=>i===all.indexOf(v)),
    '先保留第一个数作为左边已算好的结果。','还没有读到减号。')
  let acc=a
  for(const [i,n] of [b,c].entries()){
    const next=acc-n
    quiz(board+row('已算到 '+acc,'又读到 − '+n),'处理第 '+(i+1)+' 个减号，马上写回多少？',next,
      [...new Set([next,n,acc,acc+n,0,1])],
      acc+' 减 '+n+' 得 '+next+'。下一步从这个结果继续。','每次只处理这一个新数。右边还没读到的部分暂时遮住。')
    acc=next
  }
  const right=a-(b-c)
  end(board+row('左结合',acc)+row('把右边先括起来',right),'按左结合得到 '+acc+'。',
    right===acc?'本例恰好相同。换成末项非零的表达式试试。':'消去左递归后，构树和求值仍要保留原有的结合方向。')
})
