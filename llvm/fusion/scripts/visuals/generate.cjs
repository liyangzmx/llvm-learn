// Write only marked additions. The rest of each chapter stays byte-for-byte intact.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {load,groups}=require('./lessons.cjs'),render=require('./draw.js')
const root=path.join(__dirname,'../..')
const folders=fs.readdirSync(root).filter(f=>/^\d\d-/.test(f))
const available=groups.filter(n=>fs.existsSync(path.join(__dirname,n+'.cjs')))
const chosen=process.argv.length>2?process.argv.slice(2):available
const plain=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replace(/([\\*`$[\]_])/g,'\\$1')
const save=(file,s)=>{if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==s)fs.writeFileSync(file,s)}
for(const group of chosen){
  const lessons=load([group])
  for(const ch of new Set(lessons.map(f=>f.ch))){
    const folder=folders.find(dir=>fs.existsSync(path.join(root,dir,ch+'.md')))
    const file=path.join(root,folder,ch+'.md')
    const source=fs.readFileSync(file,'utf8')
    const block=new RegExp('<!-- walk:'+group+':[^ ]+ -->\\n[\\s\\S]*?<!-- /walk -->\\n\\n','g')
    const original=source.replace(block,'')
    // Subsequent additions may follow an existing illustration in the same
    // section. Use an anchor only on insertion. Later lessons can sit
    // between the original anchor and this illustration.
    const slot=id=>'<!-- keep-walk:'+id+' -->\n'
    let md=source.replace(block,blockText=>{
      const id=blockText.split(' ')[1].split(':').pop()
      const item=lessons.find(l=>l.id===id)
      return item?slot(id):''
    })
    for(const item of lessons.filter(f=>f.ch===ch)){
      const {id,title,lead,steps,sec,anchor}=item
      const name=ch+'-walk-'+id.slice(3)+'.svg'
      const start=md.search(new RegExp('^## '+Number(ch)+'\\.'+sec+' ','m'))
      assert.ok(start>=0,'Missing section '+id)
      const next=md.indexOf('\n## ',start)+1
      const previous=md.indexOf(slot(id))
      const at=previous>=0?previous:anchor?md.indexOf(anchor,start):next
      assert.ok(at>start&&at<=next&&md[at-1]==='\n','Missing insertion point '+id)
      const lines=steps.map(([label,value,note],i)=>(i+1)+'. **'+plain(label)+'**　'+plain(note)).join('\n')
      const addition='<!-- walk:'+group+':'+id+' -->\n\n### '+plain(title)+'\n\n'+plain(lead)+'\n\n!['+title+'](../assets/'+name+')\n\n'+lines+'\n\n<!-- /walk -->\n\n'
      md=md.slice(0,at)+addition+md.slice(at+(previous<0?0:slot(id).length))
      save(path.join(root,'assets',name),render(item,steps.length-1,false,true)+'\n')
    }
    assert.equal(md.replace(block,''),original)
    save(file,md)
  }
  console.log(group,lessons.length+' figures, '+lessons.reduce((n,f)=>n+f.steps.length,0)+' steps')
}
