// Verify that a reviewed source figure opens the right illustration in both editions.
'use strict'
const {load}=require('./lessons.cjs'), render=require('./draw.js')
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const root=path.join(__dirname,'../..')
const data=path.join(root,'review/figures/audit/data')
const entries=new Map()
for(const file of fs.readdirSync(data).filter(f=>f.endsWith('.tsv'))){
  for(const row of fs.readFileSync(path.join(data,file),'utf8').trimEnd().split('\n')){
    const [id,kind,verdict,refs]=row.split('\t')
    if(kind==='图')entries.set(id,{verdict,refs:refs.split(',')})
  }
}
const lessons=load(['atlas'])
const byKey=new Map(lessons.map(x=>[x.id,x]))
// Compare both directions so a deleted lesson cannot leave an orphaned audit entry.
const linked=new Set()
for(const [ref,row] of entries){
  for(const name of row.refs.filter(r=>/^\d\d-walk-atlas-/.test(r)))linked.add(ref+' → '+name)
}
let mappings=0
require('./atlas.cjs')((chapter,section,title,lead,steps,draw,opt)=>{
  const ch=String(chapter).padStart(2,'0'), id=ch+'-'+opt.key
  const lesson=byKey.get(id)
  const name=ch+'-walk-'+opt.key
  assert.equal(lesson.title,title)
  for(const ref of opt.refs){
    const audit=entries.get(ref)
    assert.ok(linked.delete(ref+' → '+name),ref+' → '+name)
    assert.ok(audit.refs.includes(chapter+'.'+section),ref+' section')
    assert.ok(['交互','部分'].includes(audit.verdict),ref)
    mappings++
  }
  const asset=fs.readFileSync(path.join(root,'assets',name+'.svg'),'utf8')
  assert.equal(asset,render(lesson,steps.length-1,false,true)+'\n',id)
  assert.equal(asset,fs.readFileSync(path.join(root,'../fusion-html/assets/images',name+'.svg'),'utf8'),id)
  assert.ok(new Set(lesson.frames.map(f=>JSON.stringify(f))).size>1,id+' has no visible change')
})
assert.deepEqual([...linked],[])
console.log(lessons.length+' plates linked to '+mappings+' source illustrations')
