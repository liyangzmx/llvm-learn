// Independent answers for the textbook examples. Check the displayed result, not just that SVG exists.
const assert=require('node:assert/strict')
const {loadDemo,sections}=require('./demos.cjs')
const files=require('node:fs').readdirSync(require('node:path').join(__dirname,'../assets/demos'))
assert.deepEqual(files.filter(f=>f.endsWith('.js')).sort(),Object.keys(sections).map(k=>k+'.js').sort())
const get=k=>loadDemo(k).lesson
function finalFrame(c){
  const last=c.steps.at(-1)
  return last.title+' '+last.note+' '+last.html.replace(/<[^>]+>/g,' ')
}
function expect(key,answers){
  const {cases}=get(key)
  for(const [i,answer] of answers.entries())assert.match(finalFrame(cases[i]),answer,key+' / '+cases[i].label)
}
const scan=get('05').custom.run
assert.match(finalFrame(scan('sumPositive(')),/sumPositive/)
assert.match(finalFrame(scan('four')),/EOF/)
assert.doesNotMatch(finalFrame(scan('if(')),/交出 ID/)
const regex=get('06').custom.run
assert.match(finalFrame(regex('ab*')),/整棵树不可空/)
assert.match(finalFrame(regex('(ab)*')),/整棵树可空/)
assert.doesNotMatch(regex('((a))').steps.at(-1).html,/stroke-dasharray/)
assert.throws(()=>regex('a|'))
const build=get('07-sets').custom.run
for(const word of ['a','b','ab','aa','aaa','aba','abb','bab','bbb']){
  assert.match(finalFrame(build(word)),new RegExp('填完 '+(word.length+1)+' 行'))
}
assert.throws(()=>build('ε 环'))
expect('07-min',[/→ 3 个/,/→ 4 个/,/→ 4 个/])
expect('08-thompson',[/双圈，接受/,/双圈，接受/,/双圈，接受/,/双圈，接受/,/双圈，拒绝/])
expect('10',[/结果为 8/,/结果为 -1/,/结果为 2/,/无法继续/])
expect('11-table',[/填表完成/,/填表完成/,/冲突格 A,a/])
expect('13-items',[/8 个项目集，9 条边/,/5 个项目集，6 条边/,/5 个项目集，4 条边/])
expect('16',[/R0.out = 2/,/R0.out = 6/,/R0.out = -6/])
expect('18',[/合一成功/,/合一成功/,/构造冲突/,/出现检查/])
expect('24',[/返回 3/,/返回 2/,/不能安全调用/])
expect('25',[/全图共 7 条边/,/全图共 6 条边/,/全图共 6 条边/])
expect('30',[/父亲是 T/,/父亲是 P/,/父亲是 E/])
expect('31',[/4 个成员/,/4 个成员/,/停止逆向收集/])
expect('33',[/2 个 φ/,/2 个 φ/,/1 个 φ/])
expect('33-copies',[/8、3、5/,/8、8、3/,/8、5、3/])
const write=get('38').custom.run
for(let s=0;s<8;s++)for(let n=1;s+n<=8;n++){
  const shared=[0,1,2,3].filter(i=>i>=s&&i<s+n)
  assert.match(finalFrame(write(s+' '+n)),new RegExp('重叠 '+shared.length+' 字节'))
}
assert.throws(()=>write('7 2'))
expect('41',[/总代价 3/,/总代价 4/,/总代价 4/,/总代价 2/])
expect('42',[/都得 3/,/都得 0/,/都得 127/,/都得 0/])
expect('47',[/4096/,/4096/,/4096/,/4096/])
expect('48',[/反推寄存器/,/反推寄存器/,/反推寄存器/,/拒绝/])
expect('50',[/0x2120/,/初值为零/,/本段未覆盖/,/0x2120/])
expect('53',[/实际计算 1 次/,/实际计算 2 次/,/实际计算 1 次/,/实际计算 4 次/])
expect('56',[/周期 12/,/周期 5 .*冲突/,/周期 6 .*还没到/,/周期 16/])
expect('58',[/结果 27/,/结果 19/,/结果 32/,/结果 3/])
expect('59',[/查到 A/,/查到 E/,/查到 E/,/没有定义 v/])
const step=get('03').custom.run
for(const s of [-999,-7,0,3,999])for(const x of [-999,-2,0,5,999]){
  const trace=step(s+' '+x)
  assert.match(finalFrame(trace),new RegExp('w0 = '+(x>0?s+x:s)+'(?![0-9])'))
  assert.match(trace.steps.at(-2).html,/0x0aa17c28.*0x0b000100.*0xd65f03c0/)
}
const read=get('07').custom.run
for(let n=1;n<=7;n++)for(let k=0;k<2**n;k++){
  const input=k.toString(2).padStart(n,'0').replaceAll('0','a').replaceAll('1','b')
  const last=read(input).steps.at(-1)
  assert.equal(last.title.endsWith('→ D'),input.endsWith('abb'),input)
}
const allocate=get('46').custom.run
for(const n of [2,3])for(let end=3;end<=12;end++)for(const policy of ['最晚','新来']){
  const trace=allocate(n+' '+end+' '+policy)
  const spill=n===3?'无':policy==='新来'||end>=10?'c':'a'
  assert.match(trace.steps.at(-1).html,new RegExp('溢出 '+spill))
}
assert.throws(()=>allocate('1 6'))
assert.throws(()=>allocate('3 13'))

// The return reads the current iteration. Only the back edge consumes its successor.
const edge=get('33-edge').custom.run
for(let n=-9;n<=9;n++){
  const c=edge(String(n)), expected=Math.max(0,n-1)
  assert.equal(c.steps.at(-1).title,'返回 '+expected+'，提前覆盖误得 '+(expected+1))
  assert.equal(c.steps.filter(f=>f.title.startsWith('经过 Q')).length,expected)
}
assert.throws(()=>edge('10'))
const split=get('46-split').custom.run
for(let a=1;a<8;a++)for(let b=1;b<8;b++){
  const c=split(a+' '+b),end=finalFrame(c)
  assert.match(end,/第 7 格从 R0 读到 37/)
  assert.match(end,a<=b?/1 次复制，0 次访存/:/0 次寄存器间复制，2 次访存/)
  assert.equal(c.steps[3].title,a<=b?'找到 '+(b-a+1)+' 个换位边界':'没有直接换位的边界')
  // Reconstruct the three rows from the final time line and check every slot.
  const rows=c.steps.at(-1).html.split('>R0</text>')[1].split('>· 空位')[0]
  const matrix=[...rows.matchAll(/>([ABx·])<\/text>/g)].map(m=>m[1])
  assert.equal(matrix.length,24)
  for(let t=0;t<8;t++){
    const column=[matrix[t],matrix[t+8],matrix[t+16]]
    assert.equal(column.filter(v=>v==='x').length,1)
    assert.equal(column[0]==='A',t<a)
    assert.equal(column[1]==='B',t>=b)
    assert.equal(column[2]==='x',t<a&&t>=b)
  }
}
assert.throws(()=>split('0 7'))

// Enumerate card orders, including legal but non-adjacent call sequences.
function* permutations(items){
  if(!items.length){yield [];return}
  for(const x of items)
    for(const rest of permutations(items.filter(y=>y!==x)))yield [x,...rest]
}
const chain=get('42-chain').custom.run
for(const order of permutations([...'ABCD'])){
  const p=id=>order.indexOf(id)
  const result=p('D')<Math.max(p('A'),p('B'))?'加法缺少输入':
    p('C')<p('A')?'误得 14':p('C')<p('B')?'误得 13':'返回 9'
  assert.equal(chain(order.join(' ')).steps.at(-1).title,result)
}
for(const order of permutations([...'kerq'])){
  const sequence=order.join('')
  assert.equal(chain(sequence).steps.at(-1).title,sequence.replace('q','')!=='ker'?
    '先后颠倒':sequence.includes('ker')?'整组通过':'不能插入')
}

// Independently count definitions with at least one future user at each cut.
const pressure=get('43-pressure').custom.run
for(const order of permutations([8,9,10,11,12]))for(const short of [false,true]){
  const text=order.join(' ')+(short?' +1':'')
  const needs={8:[6,7],9:[2],10:[8,9],11:short?[8]:[8,6],12:[10,11],13:[12,2]}
  const pos=v=>order.indexOf(v)
  if(order.some(d=>needs[d].some(x=>pos(x)>=pos(d)))){
    assert.throws(()=>pressure(text),/还没有/)
    continue
  }
  const rows=[...order,13]
  const counts=Array.from({length:7},(_,i)=>{
    const future=rows.slice(i).flatMap(x=>needs[x])
    return [2,6,7,...order.slice(0,i)].filter(x=>future.includes(x)).length
  })
  const end=pressure(text).steps.at(-1)
  assert.ok(end.title.endsWith('峰值 '+Math.max(...counts)))
  assert.ok(end.note.includes(counts.reverse().join(' → ')))
}

expect('48-fold',[/都返回 9/,/都返回 9/,/都返回 8/,/漏掉了一次加法/,/计数却少了一次/])
const fold=get('48-fold').custom.run
for(const x of [0,8,99])for(const a of [0,1])for(const b of [0,1]){
  const note=fold([x,a,b].join(' ')).steps.at(-1).note
  assert.ok(note.includes('都返回 '+(x+(a||b))+'，计数都是 0'))
}
const slots=get('48-slots').custom.run
for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){
  const end=slots(i+' '+j).steps.at(-1).note
  const off=0x60+i*8,delta=6+i+j
  const bytes=Buffer.alloc(2)
  bytes.writeInt16LE(delta)
  const field=bytes.toString('hex').match(/../g).join(' ')
  assert.ok(end.includes('位移 '+delta+' 槽（'+field+'），目标槽 '+(8+delta)+'。'))
  assert.ok(end.includes('调用槽 '+(off/8)+'，节内 0x'+off.toString(16)+'，文件 0x'+(off+64).toString(16)+'。'))
}
assert.throws(()=>slots('9 0'))

const stackTrace=get('47-last').custom.run
for(let n=-9;n<=9;n++){
  const c=stackTrace(String(n)), rounds=Math.max(1,n)
  assert.equal(c.steps.at(-1).title,'返回 '+(rounds-1)+'，sp 恢复到 4096')
  assert.equal(c.steps.filter(f=>f.title.includes('小于成立')).length,rounds-1)
  for(let i=0;i<rounds;i++){
    assert.ok(c.steps.some(f=>f.title==='先给回边留下 '+(i+1)))
    assert.ok(c.steps.some(f=>f.title==='再给出口留下 '+i))
  }
  assert.equal(c.steps.at(-3).title,'从 4084 读出 '+(rounds-1))
}
assert.throws(()=>stackTrace('-10'))

// Independently check each early chapter exercise, including negative examples.
{
  const run=k=>get(k).custom.run
  expect('01-vm',[/返回 21/,/返回 -3/,/返回 6/])
  const vm=run('01-vm')
  for(const x of [-99,-2,0,99]){
    const {steps}=vm(x+','+(-x))
    assert.ok(steps[5].title.endsWith('返回 '+(3*x+6)))
    assert.ok(steps.at(-1).title.endsWith('返回 '+(6-3*x)))
  }
  assert.throws(()=>vm('1,100'))
  expect('02-cast',[/p = 92\.0/,/p = -2\.5/,/p = 6\.0/])
  const cast=run('02-cast')
  assert.match(finalFrame(cast('-9.5,-9.5,99')),/p = -950\.0/)
  assert.throws(()=>cast('2,1.1,60'))
  assert.throws(()=>cast('1,2,0.5'))
  expect('05-blank',[/第 1 行第 3 列/,/第 2 行第 3 列/,/第 3 行第 1 列/])
  const blank=run('05-blank')
  for(const s of ['_','_/','___/___','///////']){
    const rows=s.split('/')
    const c=blank(s+'z')
    assert.ok(c.steps.at(-1).title.endsWith('第 '+rows.length+' 行第 '+(rows.at(-1).length+1)+' 列'))
    assert.match(finalFrame(c),new RegExp('净消耗 '+s.length+' 个空白字符'))
  }
  assert.throws(()=>blank('________x'))
  expect('06-float',[/接受 \.5e-2/,/拒绝 \.5e-/,/接受 2\./,/接受 3E4/,/拒绝 \./])
  const floating=run('06-float')
  for(const s of ['.1','2.','1.e+2','00.01','3e-7','9E00','2','2.e','E1','1.2.3','.e1','-2.5','1e+','1e1.5']){
    const ok=/^(?:(?:\d+\.\d*|\.\d+)(?:[eE][+-]?\d+)?|\d+[eE][+-]?\d+)$/.test(s)
    assert.equal(floating(s).steps.at(-1).title,(ok?'接受 ':'拒绝 ')+s)
  }
  assert.throws(()=>floating('0x10'))
  expect('08-rules',[/结果　ID · = · IF/,/结果　IF · = · ID/,/结果　ID · = · = · IF/])
  const lex=run('08-rules')
  for(const s of ['if','ifx','ifif=i','i=if=iff','========']){
    const tokens=s.match(/[a-z]+|=/g).map(t=>t==='if'?'IF':t==='='?t:'ID')
    assert.equal(lex(s).steps.at(-1).title,'结果　'+tokens.join(' · '))
  }
  assert.throws(()=>lex('if2'))
  expect('09-split',[/第一对在 1 和 4/,/第一对在 1 和 2/,/第 3 个字符没有/,/还缺 1 个/])
  const paired=run('09-split')
  for(const s of ['()()()()()','(((())))','((((()))))','()())','))((','((()']){
    let rest=s
    while(rest.includes('()'))rest=rest.replaceAll('()','')
    assert.equal(paired(s).steps.at(-1).title.startsWith('匹配，'),!rest,s)
  }
  assert.throws(()=>paired('(x)'))
  expect('11-prefix',[/FIRST = \{ a, b, c \}/,/FIRST = \{ a, b, c, ε \}/,/FIRST = \{ a, b \}/,/FIRST = \{ d \}/])
  const first=run('11-prefix')
  assert.equal(first('AAAAAAAA').steps.at(-1).title,'FIRST = { a, ε }')
  assert.equal(first('AaB').steps.at(-1).title,'FIRST = { a }')
  assert.throws(()=>first('AE'))
  expect('12-empty',[/空归约 2 次/,/空归约 1 次/,/空归约 0 次/,/偏移 2 遇到 c/])
  const empty=run('12-empty')
  for(const s of ['ab','acb','adb','acdb','adcb','a','ba','abb','abcd','acdbb']){
    const {steps}=empty(s)
    const ok=/^ac?d?b$/.test(s)
    assert.equal(steps.at(-1).title.startsWith('接受'),ok,s)
    if(ok){
      assert.equal(steps.filter(t=>t.title.startsWith('移进 ')).length,s.length)
      assert.equal(steps.filter(t=>t.title.includes('→ ε')).length,4-s.length)
    }
  }
  assert.throws(()=>empty('abcx'))
}
// Persistent tables, evaluation order, storage and captured environments.
{
  expect('17-buckets',[/旧表 无，新表 #4/, /旧表 #3，新表 #4/, /旧表 #2，新表 #2/])
  expect('20-order',[/保留顺序得 7，先写再读得 14/, /保留顺序得 13，先写再读得 6/, /保留顺序得 5，先写再读得 5/])
  expect('21-result',[/调用 1 次，t = 0/, /调用 1 次，t = 9/, /调用 1 次，t = 0/])
  expect('22-record',[/记录地址 4096，末字段值 9/, /记录地址 2048，末字段值 5/, /记录地址 8000，末字段值 0/])
  expect('24-scope',[/h 返回 8/, /h 返回 5/, /h 返回 5/])
  expect('51-sweep',[/保留 3 块，回收 2 块/, /保留 2 块，回收 3 块/, /保留 5 块，回收 0 块/])
  expect('52',[/统一布局 4112，紧排 4104/, /统一布局 4112，紧排 4112/, /统一布局 2056，紧排 2052/])
  expect('53-capture',[/AA 得 3，倒序得 3/, /AB 得 0，倒序得 6/, /BA 得 6，倒序得 0/])

  const buckets=get('17-buckets').custom.run
  const names=['bat','camel','dog','mouse','a','abcdefgh']
  for(const add of names)for(const query of names){
    const prior=({bat:'#1',camel:'#2',dog:'#3'})[query]||'无'
    const end=buckets(add+' '+query).steps.at(-1)
    assert.equal(end.title,'旧表 '+prior+'，新表 '+(add===query?'#4':prior))
  }
  assert.throws(()=>buckets('abcdefghi dog'))

  const order=get('20-order').custom.run, branch=get('21-result').custom.run
  const scope=get('24-scope').custom.run
  const numbers=[-99,0,2,99]
  for(const a of numbers)for(const b of numbers)for(const x of numbers){
    const input=[a,b,x].join(' ')
    assert.equal(order(input).steps.at(-1).title,'保留顺序得 '+(a+x)+'，先写再读得 '+(b+x))
    const calls=branch(input).steps
    assert.equal(calls.at(-1).title,'调用 1 次，t = '+(a<b?0:x))
    // A zero result makes the final t ambiguous. Check which branch actually wrote it.
    assert.equal(calls.at(-2).title,a<b?'放弃返回值，保留调用痕迹':'给 t 赋值 '+x)
    assert.equal(scope(input).steps.at(-1).title,'h 返回 '+(a+x))
  }
  for(const run of [order,branch,scope]){
    assert.throws(()=>run('0 100 1'))
    assert.throws(()=>run('0 1'))
  }

  const record=get('22-record').custom.run
  for(const base of [1024,9984])for(let n=1;n<=4;n++){
    const data=[-99,0,7,99].slice(0,n)
    const trace=record([base,...data].join(' '))
    assert.equal(trace.steps.at(-1).title,'记录地址 '+base+'，末字段值 '+data.at(-1))
    for(let i=0;i<n;i++){
      const first=base+i*4
      assert.ok(finalFrame(trace).includes(first+' ～ '+(first+3)))
      assert.ok(trace.steps[i+2].note.includes(' = '+first+'，'))
    }
  }
  for(const bad of ['1025 1','9988 2','1024','2048 1 2 3 4 5'])assert.throws(()=>record(bad))

  // A reaches C and E. B and D form a separate cycle. Check all 32 root sets.
  const sweep=get('51-sweep').custom.run
  for(let mask=0;mask<32;mask++){
    const roots=[...'ABCDE'].filter((_,i)=>mask&(1<<i))
    const reachable=new Set(roots.flatMap(k=>[...({A:'ACE',B:'BD',C:'CE',D:'BD',E:'E'})[k]]))
    const free=[...'EDCBA'].filter(k=>!reachable.has(k))
    const trace=sweep(roots.join('')||'-')
    assert.equal(trace.steps.at(-1).title,'保留 '+reachable.size+' 块，回收 '+free.length+' 块')
    assert.equal(trace.steps.filter(f=>f.title.startsWith('从队首取出')).length,reachable.size)
    assert.ok(trace.steps.at(-1).html.includes('>'+(free.join(' → ')||'空表')+'</text>'))
  }
  assert.throws(()=>sweep('AA'))
  assert.throws(()=>sweep('F'))

  const field=get('52').custom.run
  for(const [type,fields] of Object.entries({A:'a',B:'bc',C:'ad',D:'abcde'})){
    for(const name of 'abcde'){
      const input=type+'.'+name+' 9976'
      if(!fields.includes(name)){assert.throws(()=>field(input));continue}
      const fixed=9980+4*'abcde'.indexOf(name), packed=9980+4*fields.indexOf(name)
      assert.equal(field(input).steps.at(-1).title,'统一布局 '+fixed+'，紧排 '+packed)
    }
  }
  assert.throws(()=>field('C.d 1025'))

  const capture=get('53-capture').custom.run
  for(const seq of ['AA','AB','BA','BB','AAA','AAB','ABA','ABB','BAA','BAB','BBA','BBB']){
    // Two reflections translate x by n2 - n1. Three produce n3 - n2 + n1 - x.
    const [a,b,c]=[...seq].map(k=>k==='A'?-99:99)
    const fwd=seq.length===2?99+b-a:c-b+a-99
    const rev=seq.length===2?99+a-b:fwd
    assert.equal(capture('-99 99 '+seq+' 99').steps.at(-1).title,seq+' 得 '+fwd+'，倒序得 '+rev)
  }
  assert.throws(()=>capture('1 2 A 3'))
  assert.throws(()=>capture('1 2 ABC 3'))
}
{
  expect('28-fix',[/最小不动点为 1/,/最小不动点为 3/,/最小不动点为 0/])
  expect('29-pairs',[/分开后多报 \{ 4, 6 \}/,/两种算法都得到 \{ 5, 9 \}/,/分开后多报 \{ 6 \}/])
  expect('30-exit',[/S 不后支配 B/,/S 后支配 C/,/X 后支配 B/])
  expect('35-halves',[/读出 5 和 165/,/都读出 5/,/都读出 5/])
  expect('37-unroll',[/得 35124，判断从 6 次变成 4 次/,/得 123，判断从 5 次变成 4 次/,/得 0，判断从 1 次变成 2 次/])
  expect('39-context',[/至少记 2 个调用点，当前未区分/,/至少记 2 个调用点，当前已区分/,/至少记 1 个调用点，当前未区分/])
  expect('40-divide',[/商 7，余数 1/,/商 0，余数 6/,/商 9，余数 0/])
  expect('41-order',[/结果 -12，峰值 3 只/,/结果 3，峰值 2 只/,/结果 12，峰值 3 只/])

  // Enumerate all 126 monotone maps. Search for equality independently of the iteration.
  const fix=get('28-fix').custom.run
  for(let i=0;i<5**5;i++){
    const rule=i.toString(5).padStart(5,'0')
    if([...rule].sort().join('')!==rule)continue
    const first=[...rule].findIndex((v,x)=>Number(v)===x)
    assert.equal(fix(rule).steps.at(-1).title,'最小不动点为 '+first,rule)
  }
  assert.throws(()=>fix('10234'))
  assert.throws(()=>fix('12345'))

  const pairs=get('29-pairs').custom.run
  const fmt=values=>'{ '+[...new Set(values)].sort((x,y)=>x-y).join(', ')+' }'
  for(const a of [0,4,9])for(const b of [0,4,9])for(const c of [0,4,9])for(const d of [0,4,9]){
    const input=[a,b,c,d].join(' ')
    const answer=a===c||b===d?'两种算法都得到 '+fmt([a+b,c+d]):'分开后多报 '+fmt([a+d,c+b])
    assert.equal(pairs(input).steps.at(-1).title,answer,input)
  }
  assert.throws(()=>pairs('10 0 0 0'))

  // A block postdominates the start iff every complete forward path contains it after or at the start.
  const cover=get('30-exit').custom.run
  for(const from of 'BRCS')for(const cut of 'BRCSX'){
    const paths=['BRX','BCSX'].filter(p=>p.includes(from)).map(p=>p.slice(p.indexOf(from)))
    const witness=paths.find(p=>!p.includes(cut))
    const c=cover(from+' '+cut)
    assert.equal(c.steps.at(-1).title,cut+(witness?' 不后支配 ':' 后支配 ')+from)
    if(witness)assert.ok(finalFrame(c).includes('可走 '+[...witness].join(' → ')))
  }
  assert.throws(()=>cover('X B'))

  const halves=get('35-halves').custom.run
  for(const r of [0,15,16,128,255])for(let k=1;k<=8;k++){
    const input=r.toString(16).padStart(2,'0')+' 3c '+k
    const a=r%16%2**k,b=r%2**k
    assert.equal(halves(input).steps.at(-1).title,a===b?'都读出 '+b+'，本例相同':'读出 '+a+' 和 '+b+'，不能删')
  }
  assert.throws(()=>halves('AF CD 0'))
  assert.throws(()=>halves('GG FF 8'))

  const unroll=get('37-unroll').custom.run
  for(let n=0;n<=8;n++){
    const digits='09185736'.slice(0,n)
    const c=unroll(digits||'-')
    assert.equal(c.steps.at(-1).title,'得 '+Number(digits)+'，判断从 '+(n+1)+' 次变成 '+(Math.floor(n/2)+2)+' 次')
    assert.equal(c.steps.filter(s=>s.title.includes('接上')).map(s=>s.title.at(-1)).join(''),digits)
  }
  assert.throws(()=>unroll('123456789'))

  const context=get('39-context').custom.run
  for(let depth=0;depth<=2;depth++)for(let k=0;k<=3;k++){
    const c=context(depth+' '+k)
    assert.equal(c.steps.at(-1).title,'至少记 '+(depth+1)+' 个调用点，当前'+(k>depth?'已区分':'未区分'))
    assert.match(finalFrame(c),k>depth?/\{ X \} +\{ Y \}/:/\{ X, Y \} +\{ X, Y \}/)
  }
  assert.throws(()=>context('2 4'))

  // Verify the partial quotient for every prefix, including leading zeroes.
  const divide=get('40-divide').custom.run
  for(const x of [0,1,7,15,32,42,62,63])for(const d of [1,2,3,7,31,32,63]){
    const c=divide(x+' '+d)
    for(let i=1;i<=6;i++){
      const prefix=x>>(6-i)
      assert.ok(c.steps[i].note.endsWith(prefix+' = '+d+' × '+Math.floor(prefix/d)+' + '+prefix%d+'。'))
    }
    assert.equal(c.steps.at(-1).title,'商 '+Math.floor(x/d)+'，余数 '+x%d)
  }
  assert.throws(()=>divide('1 0'))
  assert.throws(()=>divide('64 3'))

  const order=get('41-order').custom.run
  for(const [s,value,peak] of [['2 9 −',-7,2],['99999****',59049,2],['82-31-×',12,3],['888--',8,2]]){
    const c=order(s)
    assert.equal(c.steps.at(-1).title,'结果 '+value+'，峰值 '+peak+' 只')
    assert.ok(finalFrame(c).includes('R0 = '+value)||finalFrame(c).includes('R1 = '+value))
  }
  assert.throws(()=>order('12++'))
  assert.throws(()=>order('123+'))
}

// Change one decision at a time and compare with a direct calculation.
{
  const run=key=>get(key).custom.run
  const answer=(k,input)=>finalFrame(run(k)(String(input)))
  const allChapters=Array.from({length:59},(_,i)=>String(i+1).padStart(2,'0'))
  assert.deepEqual([...new Set(Object.keys(sections).map(k=>k.slice(0,2)))].sort(),allChapters)
  expect('04',[/省 17700 毫秒/,/打平/,/深入优化省 30 毫秒/])
  for(const n of [0,599,600,601,9999]){
    const t=2000+120*n-(20000+90*n)
    assert.ok(answer('04',n).includes(!t?'打平':(t>0?'深入优化':'快速构建')+'省 '+Math.abs(t)+' 毫秒'))
  }
  expect('14',[/保留 T，从 v 重试/,/弹出 T，保留 \)/,/弹出 T，保留 -/])
  for(const c of ['v','(','-',')','$']){
    const trial=answer('14','******'+c+(c==='$'?'':'$'))
    assert.match(trial,/跳过 6 个符号/)
    assert.ok(trial.includes('v('.includes(c)?'从 '+c+' 重试':'弹出 T，保留 '+c))
  }
  expect('44-lanes',[/2 只窄寄存器，1 只宽/,/2 只窄寄存器，0 只宽/,/0 只窄寄存器，0 只宽/])
  for(let bits=0;bits<16;bits++)for(let r=0;r<4;r++){
    const mask=bits.toString(2).padStart(4,'0')
    const available=15^(bits|8>>r)
    const wide=Number((available&3)===3)+Number((available&12)===12)
    const narrow=available.toString(2).replaceAll('0','').length
    assert.ok(answer('44-lanes',mask+' '+r).includes('剩 '+narrow+' 只窄寄存器，'+wide+' 只宽'))
  }
  expect('45-heat',[/交换 3844，汇合 7688/,/交换 24，汇合 48/,/交换 0，汇合 0/])
  assert.match(answer('45-heat','99 99'),/交换 39204，汇合 78408/)
  expect('46-matrix',[/5、4、4、3/,/3、6、5、8/,/5、4、4、3/])
  // Two paths through B give constant edge costs for each pair (A,C).
  for(let x=0;x<10;x++)for(let y=0;y<10;y++){
    const best=[[4,3],[3,6],[3,5],[2,8]].map(([a,b])=>Math.min(x+a,y+b))
    assert.ok(answer('46-matrix',x+' '+y).includes('四格费用依次是 '+best.join('、')))
  }
  expect('47-align',[/32 字节/,/32 字节/,/48 字节/])
  for(const a of [4,8])for(let n=1;n<=4;n++){
    const c=run('47-align')(n+' '+a)
    let p=16+n*4
    while(p%a)p++
    assert.equal(c.steps[2].title,'数组从偏移 '+p+' 开始')
    assert.equal(c.steps[3].title,'栈帧共 '+(n<=2?32:48)+' 字节')
  }
  expect('48-repeat',[/共同前缀长 2/,/共同前缀长 3/,/共同前缀长 0/])
  for(const word of ['ABA','AAAAAAA','ABACABAC','ABCDABC'])for(let a=0;a<word.length;a++)for(let b=a+1;b<word.length;b++){
    let length=0
    for(let k=1;a+k<=b&&b+k<=word.length;k++)
      if(word.slice(a,a+k)===word.slice(b,b+k))length=k
    assert.ok(answer('48-repeat',[word,a,b].join(' ')).includes('共同前缀长 '+length))
  }
  expect('49-call',[/0x94000003.*03 00 00 94/,/0x97FFFFFF.*FF FF FF 97/,/没有对齐/,/超出范围/])
  assert.match(answer('49-call',134217724),/0x95FFFFFF/)
  assert.match(answer('49-call',-134217728),/0x96000000/)
  assert.match(answer('49-call',-134217732),/超出范围/)
  assert.match(answer('49-call',0),/反解回 0x40000000/)
  expect('54',[/只有 let/,/两边都相容/,/只有 let/])
  assert.match(answer('54','bb'),/两边都相容/)
  expect('55-stride',[/16 次，逐列 64 次/,/16 次，逐列 64 次/,/16 次，逐列 16 次/])
  for(let n=1;n<=8;n++){
    run('55-stride')(String(n)).steps.forEach((step,i)=>{
      assert.ok(step.html.includes('累计 '+2*(i+1)+' 次'))
      assert.ok(step.html.includes('累计 '+(n===8?(i<4?8:16):8*(i+1))+' 次'))
    })
  }
  expect('56-names',[/最少要 2 只/,/最少要 3 只/,/最少要 1 只/])
  for(let d=1;d<=6;d++)for(let interval=1;interval<=4;interval++){
    const occupied=Array(40).fill(0)
    for(let start=0;start<32;start+=interval)for(let t=0;t<d;t++)occupied[start+t]++
    assert.ok(answer('56-names',d+' '+interval).includes('最少要 '+Math.max(...occupied)+' 只'))
  }
  for(const [key,bad] of Object.entries({'04':'10000','14':'v','44-lanes':'0010 4','45-heat':'100 0',
    '46-matrix':'1 15','47-align':'2 16','48-repeat':'ABC 1 1','49-call':'1000000000','54':'if','55-stride':'9','56-names':'6 0'}))
    assert.throws(()=>run(key)(bad))
}
