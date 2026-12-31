window.paperLab('safe-div',[
  ['改写',[['raw','直接提前做除法'],['guard','先把零除数换成 1']]],
  ['d',[0,4,-3,101].map(k=>[k,k])]
],({row,strip,ask,end},mode,input)=>{
  const d=+input,den=d===0&&mode==='guard'?1:d
  const src=row('原式','d == 0 ? 0 : 100 / d')+
    row('改写的第一步',mode==='raw'?'t = 100 / d':'t = 100 / (d == 0 ? 1 : d)')+
    row('改写的第二步','d == 0 ? 0 : t')
  ask(src,'原程序走哪一条路？',d?'divide':'skip',[['skip','直接返回 0'],['divide','先做除法']],
    '取 d = '+d+'，使用 C 有符号整数除法。','条件运算符只求被选中的分支。商碰巧为 0 也可能执行过除法。')
  const v=d?Math.trunc(100/d):0
  const next=src+row('原程序返回',v)
  ask(next,'改写后，第一步能定义 t 吗？',den?'ok':'bad',[['ok','能'],['bad','会除以零']],
    '这一次 t 在选择返回值以前就要求出来。','在第一步的分母里代入 d = '+d+'，只看实际用作除数的数。')
  const final=next+row('提前计算',den?'t = '+Math.trunc(100/den):'无定义',true)
  ask(final,'这个改写对所有 int 输入都成立吗？',mode==='guard'?'yes':'no',[['yes','成立'],['no','有反例']],
    '一组相同的输出不能证明所有输入都合法。','把 d = 0 单独验一遍。100 除以非零 int 时商可表示。')
  end(final,den?'这一次两边都返回 '+v+'。':'改写后除法无定义。',mode==='guard'?
    'd 为零时暂算得到 100，再选 0。非零时不改分母。两类输入都满足原约定。':
    '只要允许 d 为 0，直接外提就不成立。把 d 改成 101 还会发现，返回 0 并不代表跳过了除法。')
})
