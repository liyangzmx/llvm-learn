'use strict'
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const groups=['front','automata','middle','back','depth','atlas']
const coordinates={box:4,text:2,dot:3,line:4,arrow:4,path:0,rect:4}
const methods=Object.keys(coordinates)
const two=n=>String(n).padStart(2,'0')
function load(names=groups.filter(n=>fs.existsSync(path.join(__dirname,n+'.cjs')))){
  const lessons=[]
  for(const group of names){
    assert.ok(groups.includes(group),group)
    const file=path.join(__dirname,group+'.cjs')
    require(file)((chapter,section,title,lead,steps,draw,options={})=>{
      const ch=two(chapter), sec=String(section)
      const suffix=options.key||sec
      const id=ch+'-'+suffix
      assert.ok(!lessons.some(x=>x.id===id),'Repeated figure '+id)
      assert.ok(title&&lead&&steps.length>=3&&steps.length<=6,id+' '+title)
      for(const row of steps)assert.ok(row.length===3&&row.every(s=>typeof s==='string'&&s.length),id+' '+JSON.stringify(row))
      // Record only a small set of drawing instructions. Both editions replay the same data.
      const frames=steps.map((step,i)=>{
        const ops=[]
        const g=Object.fromEntries(methods.map(method=>[method,(...args)=>{
          while(args.length&&args.at(-1)===undefined)args.pop()
          const n=coordinates[method],where=id+' step '+(i+1)+' '+method+' '+args.join(' ')
          assert.ok(args.length>=n&&args.slice(0,n).every(Number.isFinite),where)
          assert.ok(args.every(v=>typeof v!=='number'||Number.isFinite(v)),where)
          if(method==='path')assert.ok(typeof args[0]==='string'&&!/undefined|NaN|null|true|false/.test(args[0]),where)
          if(['text','box','dot'].includes(method))assert.ok(args[n]!=null,where)
          ops.push([method,...args])
        }]))
        draw(i,g)
        assert.ok(ops.length,id+' empty frame')
        return ops
      })
      lessons.push({id,ch,sec,title,lead,steps,frames,anchor:options.before})
    })
  }
  return lessons
}
module.exports={load,groups}
