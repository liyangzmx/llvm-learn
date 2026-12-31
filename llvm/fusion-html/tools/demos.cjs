// Keep the original #demo and #play links. Further demos in a chapter get a stable suffix.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../assets')
const sections={
  '01':2,'01-vm':3,'02-cast':1,'03':3,'04':3,'05':4,'05-blank':4,'06':2,'06-float':3,'07':3,'07-sets':5,
  '07-min':6,'08-thompson':1,'08-rules':3,'08':4,'09-split':1,'10':1,'11-prefix':2,'11':3,'11-table':4,
  '12-empty':3,'12':4,'13-items':2,'13':4,'14':2,'15':4,'16':3,'17-buckets':2,'17':3,'18':5,'19':1,'20':3,
  '20-order':4,'21-result':2,'21':3,'22':3,'22-record':3,'23':2,'24':3,'24-scope':4,'25':2,'26':2,'27':4,
  '28':2,'28-fix':6,'29':2,'29-pairs':5,'30':3,'30-exit':5,'31':1,'32':4,'33':3,'33-copies':5,'33-edge':5,
  '34':3,'35':3,'35-halves':4,'36':3,'37':1,'37-unroll':4,'38':1,'39-context':2,'40':2,'40-divide':4,
  '41':2,'41-order':4,'42':3,'42-chain':4,'43':3,'43-pressure':5,'44':2,'44-lanes':5,'45':4,'45-heat':5,
  '46':2,'46-split':4,'46-matrix':5,'47-align':3,'47':4,'47-last':4,'48-fold':2,'48-repeat':3,'48':4,
  '48-slots':5,'49':2,'49-call':3,'50':1,'51-sweep':2,'51':3,'52':3,'53-capture':1,'53':3,'54':4,'55':2,
  '55-stride':3,'56':3,'56-names':4,'57':3,'58':2,'59':2
}
function loadDemo(key){
  const file='demos/'+key+'.js'
  const scripts=['demo-art.js']
  if(key.startsWith('11'))scripts.push('predict.js')
  if(['25','30','31','33'].includes(key))scripts.push('sum-graph.js')
  scripts.push(file)
  let lesson
  const scope=vm.createContext({window:{lessonDemo(data){assert.ok(!lesson,key);lesson=data}}})
  for(const filename of scripts)vm.runInContext(fs.readFileSync(path.join(root,filename),'utf8'),scope,{filename,timeout:2500})
  assert.ok(lesson?.title&&lesson.intro&&lesson.cases?.length>=2,key)
  for(const c of lesson.cases){
    assert.ok(c.label&&c.steps.length>=2,key)
    for(const s of c.steps)assert.ok(s.title&&s.note&&s.html&&s.portrait,key+' '+c.label)
  }
  return {lesson,scripts}
}
function catalogue(){
  return Object.keys(sections).sort((a,b)=>+a.slice(0,2)-b.slice(0,2)||sections[a]-sections[b]).map(key=>{
    const {lesson,scripts}=loadDemo(key)
    const suffix=key.slice(2)
    // Use an actual frame rather than a potentially unrelated illustration from the chapter.
    const sample=lesson.cases[0].steps
    const poster=sample[Math.floor(sample.length*.7)].html.replaceAll('frame-',key+'-poster-')
    return {key,scripts,poster,custom:!!lesson.custom,id:key.slice(0,2),section:sections[key],anchor:'demo'+suffix,play:'play'+suffix,
      title:lesson.title,intro:lesson.intro,cases:lesson.cases.length,steps:lesson.cases.reduce((n,c)=>n+c.steps.length,0)}
  })
}
module.exports={sections,loadDemo,catalogue}
