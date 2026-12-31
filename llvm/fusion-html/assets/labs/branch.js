window.paperLab('branch',[
  ['当前元素',[['-2','−2'],['0','0'],['5','5']]],
  ['条件',[['gt','x > 0'],['ge','x ≥ 0']]]
],({strip,row,cells,quiz,end},value,op)=>{
  const v=Number(value),s=3,take=op==='gt'?v>0:v>=0
  const board=cells([['旧和 s',s],['输入 x',v]])+row('测试条件',op==='gt'?'x > 0':'x ≥ 0')
  quiz(board,'会进入加法块吗？',take?'yes':'no',[['yes','会'],['no','跳过']],
    take?'本轮走过加法块。':'本轮直接走到汇合处。','等于 0 时，严格大于不成立。')
  const join=board+row('实际来路',take?'从加法块进入':'从测试块直接进入')
  quiz(join,'到汇合处，按哪一条来路取值？',take?'new':'old',[['old','沿用 s'],['new','取 s + x']],
    'φ 靠进入的边选择。两个候选碰巧相等时也遵循同一规则。','先用手盖住没有经过的那条边。')
  const result=take?s+v:s
  quiz(join,'这一轮返回多少？',result,[0,1,3,5,8],
    '下一轮才会把这个数当成旧和。','只有加法路径真的把 x 加到旧和上。')
  end(join,'返回 '+result+'。',v?'把 x 改成 0，再切换条件。':'即使返回值相同，零是否经过加法块仍取决于等号。')
})
