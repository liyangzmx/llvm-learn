// Exercise public routes and the real controls, including several players on one page.
const assert=require('node:assert/strict'),{catalogue,loadDemo}=require('./demos.cjs')
module.exports=async function testDemos(p,open){
  const demos=catalogue()
  await open('demos.html')
  const cards=await p.$$eval('.tile',tiles=>tiles.map(t=>t.querySelector('a').getAttribute('href')))
  assert.deepEqual(cards,demos.map(d=>d.id+'.html#'+d.play))
  await p.type('.demo-filters input','第7章')
  assert.equal((await p.$$('.tile:not([hidden])')).length,3)
  await p.select('.demo-filters select','1')
  assert.equal((await p.$$('.tile:not([hidden])')).length,0)
  await p.select('.demo-filters select','')
  for(const d of demos){
    const {lesson}=loadDemo(d.key)
    if(!lesson.custom&&d.anchor==='demo')continue
    await p.goto(new URL(d.id+'.html#'+d.play,p.url()).href)
    const root='#stage #'+d.anchor
    await p.waitForSelector(root+' .scene svg')
    const read=()=>p.$eval(root+' .step-head strong',e=>e.textContent)
    assert.equal(await read(),lesson.cases[0].steps[0].title)
    if(lesson.custom){
      await p.click(root+' .try-input')
      const field='.demo-input[open] input'
      await p.$eval(field,e=>{e.value='<>!';e.form.requestSubmit()})
      assert.ok(await p.$eval('.demo-input[open] [role=alert]',e=>e.textContent.length>0),d.key)
      await p.$eval(field,(e,s)=>{e.value=s;e.form.requestSubmit()},lesson.custom.initial)
      const trial=lesson.custom.run(lesson.custom.initial)
      await p.$eval(root+' .rail input',e=>{e.value=e.max;e.dispatchEvent(new Event('input'))})
      assert.equal(await read(),trial.steps.at(-1).title)
      await p.$eval(root+' [data-case="0"]',e=>e.click())
      assert.equal(await read(),lesson.cases[0].steps[0].title)
    }
    await p.keyboard.press('Escape')
    await p.waitForSelector('article #'+d.anchor)
    await p.waitForFunction(a=>location.hash==='#'+a,{},d.anchor)
  }
}
