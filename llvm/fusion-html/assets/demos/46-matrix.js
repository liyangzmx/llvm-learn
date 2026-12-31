(() => {
  'use strict'
  const {box,cells,text,step}=window.demoArt
  function run(input){
    if(!/^\d\s+\d$/.test(input))throw Error('请输入 B 两个选项各自的费用，都是 0 到 9 的整数。')
    const u=input.split(/\s+/).map(Number), ab=[[2,2],[1,4]],bc=[[2,1],[1,4]]
    const scores=[],pick=[],steps=[]
    const row=(y,values,active)=>cells(20,y,320,43,values,active,17)
    for(let k=0;k<4;k++){
      const a=k>>1,c=k%2
      const cost=u.map((v,b)=>ab[a][b]+v+bc[b][c])
      const b=cost[0]<=cost[1]?0:1
      scores.push(cost[b]);pick.push(b)
      const sum=j=>'B = '+j+'　'+ab[a][j]+' + '+u[j]+' + '+bc[j][c]+' = '+cost[j]
      const left=text(180,19,'固定 A = '+a+' 和 C = '+c)+
        row(43,['左边','B 自己','右边'],-1)+
        box(20,101,320,46,sum(0),b===0?'hot':'')+box(20,159,320,46,sum(1),b===1?'hot':'')+
        text(180,232,cost[0]===cost[1]?'同价，先记 0':'保留费用较小的一行',16)
      const entry=j=>scores[j]===undefined?'·':scores[j]+' / '+pick[j]
      const right=text(180,19,'最低费用 / 回填的 B')+
        row(43,['A ＼ C','C = 0','C = 1'],-1)+
        row(101,['A = 0',entry(0),entry(1)],a===0?1+c:-1)+row(159,['A = 1',entry(2),entry(3)],a===1?1+c:-1)
      steps.push(step('固定两端为 '+a+'、'+c+'，回填 B = '+b,
        '在左矩阵读第 '+a+' 行，在右矩阵读第 '+c+' 列，行列从零算起。两张表必须用同一项 B。'+
        (k===3?'四格费用依次是 '+scores.join('、')+'。等外围确定了 A 和 C，再按对应格恢复 B。':'两种选择分别花 '+cost.join(' 和 ')+'，把较小值和选择一起写到右边。'),left,right))
    }
    return {label:'费用 '+u.join('、'),steps}
  }
  window.lessonDemo({title:'消去 B，怎样记住该给它哪只寄存器？',intro:'沿用正文 A—B—C 的两张费用矩阵，改动 B 两个选项的单点费用。每步固定两端，试完 B 的所有可能，再给归约表填一格。',
    cases:['1 3','6 0','1 2'].map(run),custom:{prompt:'依次填 B 取 0 和取 1 的费用，各为 0 到 9，空格分隔。',initial:'2 1',run}})
})()
