'use strict'
const assert=require('node:assert/strict')

// The graph below uses shared boundaries for concatenation in the literal tail.
// Each triple is a labelled edge. The empty string denotes an epsilon edge.
const edges=[[0,'',1],[0,'',7],[1,'',2],[1,'',4],[2,'a',3],[4,'b',5],
  [3,'',6],[5,'',6],[6,'',1],[6,'',7],[7,'a',8],[8,'b',9],[9,'b',10]]
const letters=['a','b']
function closure(seed){
  const seen=new Set(seed)
  for(const v of seen)for(const [p,label,q] of edges)if(v===p&&!label)seen.add(q)
  return [...seen].sort((a,b)=>a-b)
}
function advance(states,ch){
  return closure(edges.filter(([p,c])=>c===ch&&states.includes(p)).map(e=>e[2]))
}
const names='ABCDE',sets=[closure([0])],table=[]
for(const states of sets){
  table.push(letters.map(ch=>{
    const next=advance(states,ch)
    let n=sets.findIndex(t=>t.join()===next.join())
    if(n<0)n=sets.push(next)-1
    return names[n]
  }).join(''))
}
assert.deepEqual(table,['BC','BD','BC','BE','BC'])
assert.deepEqual(sets.map(t=>t.includes(10)),[false,false,false,false,true])
const groups=['ABCD/E']
while(true){
  const partition=groups.at(-1).split('/')
  const next=partition.flatMap(part=>{
    const targets=new Map()
    for(const v of part){
      const key=[...table[names.indexOf(v)]].map(q=>partition.findIndex(p=>p.includes(q))).join()
      targets.set(key,(targets.get(key)||'')+v)
    }
    return [...targets.values()]
  }).join('/')
  if(next===groups.at(-1))break
  groups.push(next)
}
assert.deepEqual(groups,['ABCD/E','ABC/D/E','AC/B/D/E'])
for(let i=1;i<512;i++){
  const input=[...i.toString(2).slice(1)].map(b=>letters[+b]).join('')
  const state=[...input].reduce((n,c)=>names.indexOf(table[n][letters.indexOf(c)]),0)
  assert.equal(sets[state].includes(10),input.endsWith('abb'))
}
function row(g,y,items,current=-1,span=360,h=38,size=17){
  const d=span/items.length
  items.forEach((v,j)=>g.box(200-span/2+(j+.5)*d,y,d-5,h,v,Array.isArray(current)?current.includes(j):current===j,size))
}
function link(g,x,y,u,v,active=false,r=18,empty=false){
  const len=Math.hypot(u-x,v-y),dx=(u-x)*r/len,dy=(v-y)*r/len
  g.arrow(x+dx,y+dy,u-dx,v-dy,active,empty)
}
function branch(g,nodes,pairs,focus){
  pairs.forEach(([p,q])=>link(g,...nodes[p].slice(0,2),...nodes[q].slice(0,2),focus===q))
  nodes.forEach(([x,y,v],k)=>g.dot(x,y,18,v,k===focus))
}
module.exports=add=>{
  add(6,1,'拿到空串，和无从选择有什么区别','先从左边拿到 a。想拼出结果，还要能从右边拿到一项。请沿线找到右侧确实能拿到的项，再看能写出几个答案。',[
    ['先拿一个字符','左边只有 a','把刚取的 a 写在纸上。两次实验都从这张纸开始，差别只在下一次能选什么。'],
    ['右侧允许选空串','{ε} 有一个成员','圈住 ε 这一个成员。选它时不用再写一个字符，但确实做完了一次选择。'],
    ['完成第一次连接','{a} · {ε} = {a}','把两段接起来，纸上仍然只有 a。接上长度为零的串，不会把前面的 a 擦掉。'],
    ['换成空集','{a} · ∅ = ∅','空集里连 ε 也没有，第二次选择无法完成。只拿到左段还不算拼出一个完整结果。']
  ],(i,g)=>{
    g.box(200,34,108,40,'左段 a',i===0)
    if(i>=1){
      g.path('M200 55V76H99V101',i===1)
      g.box(99,130,157,54,'右侧有 ε',i===1)
      g.dot(99,191,18,'ε',i===1)
    }
    if(i>=2){
      g.arrow(99,211,99,236,i===2)
      g.box(99,260,160,44,'拼成 a',i===2)
      g.text(99,312,'有一个结果',16,'teal')
    }
    if(i===3){
      g.path('M200 55V76H301V101',true)
      g.box(301,130,157,54,'右侧是 ∅',true)
      g.text(301,191,'没有可选项',16,'accent')
      g.line(270,215,332,215,true)
      g.box(301,260,160,44,'无法拼成',true)
      g.text(301,312,'零个结果',16,'accent')
    }
  })
  add(6,2,'把 (a|b)*abb 拆成一棵树','读到星号时先向左找它管辖的范围。下面用圆点表示连接，竖线表示二选一。叶子中有同名的 a 或 b，它们在式子里的位置不同。',[
    ['先看括号','a 或 b','左下角的两片叶子是两个备选项。走一支只取一个字母，不要求先取 a 再取 b。'],
    ['给选择加星号','前段可取零次','每重复一次都能重新选择。取零次得到空串，取三次则可以得到 aab。'],
    ['单独接好末尾','a · b · b','末尾三个字符在星号右边，必须按次序出现，哪一个都不能省掉。两个 b 也要各画一片叶子。'],
    ['把两段接上','aab + abb → aababb','左边取 aab，右边固定为 abb。若只交出 aab，左边虽然能认完，右边却一个字符都没拿到。']
  ],(i,g)=>{
    const nodes=[[96,189,'|'],[43,256,'a'],[149,256,'b'],[96,118,'*'],[289,120,'·'],[221,188,'a'],[330,188,'·'],[286,256,'b'],[371,256,'b'],[196,45,'·']]
    const sizes=[3,4,9,10]
    branch(g,nodes.slice(0,sizes[i]),[[0,1],[0,2],[3,0],[4,5],[4,6],[6,7],[6,8],[9,3],[9,4]].filter(pair=>pair[0]<sizes[i]),[0,3,4,9][i])
    g.text(95,307,i===0?'任选一个':'重复零次或多次',16,'teal')
    if(i>=2)g.text(299,307,'固定尾串 abb',16,'teal')
    if(i===3)g.text(261,44,'连接',16,'accent')
  })
  add(6,3,'小数点后面还缺几个字符','把 .5e-2 写成五个格子。先用手指遮住最后一格，只沿指数那一段检查，看看何时有资格交出一个完整浮点数。',[
    ['认出小数部分','.5 已经合格','小数点前没有数字，点后就至少要有一位。格子里的 5 正好补齐这个要求。'],
    ['试读指数开头','读到 e','此时可以回想刚才的 .5，但不能把 .5e 当成一个完整的浮点数，e 还需要后面的指数。'],
    ['可选符号','负号不算数字','减号说明指数的符号。把它删掉也可以，但只留下它而没有数字就不行。'],
    ['补齐一个数字','.5e-2 可以结束','最后的 2 满足至少一位数字的要求。继续读到数字还可以延长，现在停下也可以。']
  ],(i,g)=>{
    row(g,46,['.','5','e','−','2'],i===0?[0,1]:i+1,355,46,22)
    const top=['小数 .5','指数 e','符号 −','数字 2']
    for(let k=0;k<=i;k++){
      const x=[89,200,271,342][k]
      g.path('M'+x+' 71V'+(101+k*46)+'H'+(k?155:124),k===i)
      if(k===0)g.box(202,101,148,36,top[k],k===i)
      else g.box(81,101+k*46,142,36,top[k],i===k)
    }
    g.box(200,295,350,47,['可以停在 .5','继续找指数数字','还缺至少一位数字','可以停在 .5e-2'][i],true)
  })
  add(6,4,'四段开头只能留下三种记忆','先假想一台只有三个状态的机器。给它喂四种只含左括号的开头。图中挑一种可能的重复，看看相同的后文怎样让这台机器犯难。',[
    ['把四个开头排开','0、1、2、3 个左括号','第一行的 ε 表示还没读入任何字符。把这一种也算进去，共有四段需要区分的历史。'],
    ['三种记忆必有重复','四个开头，三个状态','给每个开头填入一个状态名。即使前三个开头各占一个不同的名字，第四个也只能复用某一个。'],
    ['假设一和三重合','两次都落在 B','这个例子把一个和三个左括号送进 B。换成别的两种长度重合，也能照同一个办法找出矛盾。'],
    ['接上同一个右括号','一段配平，另一段未配平','从 B 出发读同一个右括号，机器只能给出同一答案。但第一段应当接受，第二段还差两个右括号。']
  ],(i,g)=>{
    const y=[46,117,188,259]
    y.forEach((t,j)=>{
      g.box(60,t,88,39,['ε','(','( (','( ( ('][j],i>=2&&j%2===1)
      if(i>0&&j<3){g.arrow(105,t,167,t);g.dot(189,t,20,'ABC'[j],i>=2&&j===1)}
    })
    if(i>=2)g.path('M105 259H136V142L171 129',true,true)
    if(i===3){
      g.arrow(210,117,283,117,true)
      g.text(248,97,')',18,'accent')
      g.box(335,117,97,48,'同一答案',true)
      g.text(292,203,'( )　配平',17,'teal')
      g.text(292,246,'( ( ( )　还差两个',16,'accent')
    }
    g.text(200,313,'状态只记当前位置，无法再问来路',16,'muted')
  })
}
