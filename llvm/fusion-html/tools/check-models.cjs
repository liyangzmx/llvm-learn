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
