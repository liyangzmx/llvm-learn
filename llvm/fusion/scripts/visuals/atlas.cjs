// A lesson can replace several views of one example. Keep the mapping by source figure.
'use strict'
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const directory=path.join(__dirname,'atlas')
const files=fs.readdirSync(directory).filter(f=>/^r[123]-[\w-]+\.cjs$/.test(f)).sort()
module.exports=add=>{
  const seen=new Set()
  for(const file of files){
    require(path.join(directory,file))((chapter,section,title,lead,steps,draw,opt)=>{
      assert.match(opt.key,/^atlas-[a-z0-9-]+$/)
      assert.ok(opt.refs?.length,opt.key)
      for(const ref of opt.refs){
        assert.match(ref,/^[龙虎码]\d\d-\d\d\d$/)
        assert.ok(!seen.has(ref),'Repeated source figure '+ref)
        seen.add(ref)
      }
      add(chapter,section,title,lead,steps,draw,{...opt,round:Number(file[1])})
    })
  }
}
if(require.main===module){
  const rows=[]
  module.exports((chapter,section,title,lead,steps,draw,opt)=>{
    const key=String(chapter).padStart(2,'0')+'-walk-'+opt.key
    rows.push({chapter,section,title,lead,steps,key,refs:opt.refs,round:opt.round})
  })
  console.log(JSON.stringify(rows))
}
