// Offline touch and desktop layouts. Use the same local Chrome as test.cjs.
const assert=require('node:assert/strict'), path=require('node:path')
const {pathToFileURL}=require('node:url')
const root=path.resolve(__dirname,'..')
const sizes=[[320,568],[568,320],[375,667],[667,375],[390,844],[844,390],[540,840],
  [744,1133],[1133,744],[768,1024],[834,1194],[1194,834],[834,1210],[1210,834],
  [1440,900],[1920,1080],[2560,1440]]
async function main(){
  const browser=await require('puppeteer-core').launch({executablePath:process.env.CHROME})
  try{
    const p=await browser.newPage(),errors=[]
    p.setDefaultTimeout(5000)
    p.on('pageerror',e=>errors.push([p.url(),e.message]))
    const open=(name,hash='')=>p.goto(pathToFileURL(path.join(root,name+'.html')).href+hash)
    const view=(width,height,touch=true)=>p.setViewport({width,height,isMobile:touch,hasTouch:touch,isLandscape:width>height})
    const settle=()=>p.evaluate(async()=>{
      await document.fonts.ready
      await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))
    })
    const within=async(selector,caption)=>{
      const bad=await p.$$eval(selector,nodes=>nodes.filter(el=>{
        if(!el.getClientRects().length)return false
        const r=el.getBoundingClientRect()
        return r.left< -1||r.right>innerWidth+1||r.top< -1||r.bottom>innerHeight+1||el.scrollWidth>el.clientWidth+2
      }).map(el=>el.id||el.className||el.tagName))
      assert.deepEqual(bad,[],caption)
    }
    for(const [w,h] of sizes){
      await view(w,h,w<1400)
      const tag=w+'x'+h
      for(const name of ['index','13','35','44','glossary','figures','demos']){
        await open(name);await settle()
        await within('.mast .wrap,.mast .tools,.mast nav',tag+' '+name)
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),tag+' '+name)
        if(!['index','13'].includes(name))continue
        assert.equal(await p.$eval('[data-jump]',el=>!!el.offsetWidth),w<1000,tag)
        if(w<1000){
          await p.tap('[data-jump]');await within('#jump,#jump .dialog-head',tag)
          const link='#jump nav a:nth-child(2)'
          const hash=await p.$eval(link,el=>el.hash)
          await p.tap(link);await p.waitForFunction(h=>location.hash===h&&!document.querySelector('#jump').open,{},hash)
        }
        if(name==='13'){
          await p.click('article .plate')
          await p.click('#zoom [data-fit]');await p.click('#zoom [data-in]')
          assert.equal(await p.$eval('#zoom output',e=>e.textContent),'150%',tag)
          await within('#zoom,#zoom .dialog-head,#zoom button',tag)
          await p.click('#zoom [data-close]')
        }
      }
      await open('08','#play-08-1-dfa');await settle()
      await within('#stage,.stage-top,#stage .scene,#stage .demo-config,#stage .demo-ctrl,#stage button',tag+' diagram')
      assert.ok(await p.$('#stage .walk-player [data-plot]'),tag+' diagram')
      await open('13','#play');await settle()
      await within('#stage,.stage-top,#stage .scene,#stage .demo-config,#stage .demo-ctrl,#stage button',tag)
      assert.ok(await p.$eval('#stage .scene',el=>el.clientHeight>130&&el.scrollHeight<=el.clientHeight+2),tag)
    }
    // Keep the same page and player alive while resizing the desktop window.
    await view(1280,900,false);await open('13');await settle()
    await p.click('article #demo [data-next]')
    let previous=790
    for(const w of [1280,1440,1920,2560]){
      await view(w,900,false);await settle()
      const layout=await p.evaluate(()=>{
        const rect=s=>document.querySelector(s).getBoundingClientRect()
        const column=rect('.reading-body'),side=rect('aside')
        return {
          width:column.width,side:side.left>column.right&&side.right<=innerWidth,
          text:['p','.listing','.table-wrap'].map(s=>rect('article>section>'+s).width),
          panels:['#demo','.trial','.walk .plate','.walk-bar'].map(s=>{
            const r=rect('article '+s)
            return [Math.round(r.width),Math.round(r.left+r.right-column.left-column.right)]
          }),
          step:document.querySelector('#demo .rail input').value
        }
      })
      assert.ok(layout.width>previous&&layout.side,'reading width at '+w)
      assert.ok(layout.text.every(width=>Math.abs(width-layout.width)<1),'text at '+w)
      assert.deepEqual(layout.panels,Array(4).fill([790,0]),'centered players at '+w)
      assert.equal(layout.step,'2')
      previous=layout.width
    }
    const font=()=>p.$eval('article',el=>parseFloat(getComputedStyle(el).fontSize))
    const wideFont=await font()
    await p.click('[data-size]');await p.click('[data-size]')
    await view(960,900,false);await settle()
    assert.equal(await font(),22)
    assert.equal(await p.$eval('aside',el=>el.offsetWidth),0)
    for(let i=0;i<3;i++)await p.click('[data-size]')
    assert.equal(await p.$eval('[data-size] b',el=>el.textContent),'A')
    assert.ok(await font()<wideFont)
    await view(2560,900,false);await settle()
    assert.equal(await font(),wideFont)
    await view(390,844)
    let steps=0
    for(const {id,play,anchor} of require('./demos.cjs').catalogue()){
      await open(id,'#'+play)
      await p.waitForSelector('#stage #'+anchor)
      const result=await p.evaluate(()=>{
        const q=s=>document.querySelector('#stage '+s), picker=q('.case-picker select'),input=q('input')
        let n=0
        for(const option of picker.options){
          picker.value=option.value;picker.dispatchEvent(new Event('change'))
          for(let i=1;i<=+input.max;i++){
            input.value=i;input.dispatchEvent(new Event('input'))
            const svg=q('.scene svg'),view=svg?.viewBox.baseVal
            if(!view||view.width>500||view.height<350||/undefined|NaN/.test(svg.outerHTML+q('.step-caption').textContent))
              throw new Error(option.label+' step '+i)
            n++
          }
        }
        return n
      })
      steps+=result
    }
    // Swipe a real touch pointer, then check that panning a magnified diagram cannot advance it.
    const swipe=async selector=>{
      const y=await p.$eval(selector,el=>{const r=el.getBoundingClientRect();return Math.round(r.top+r.height/2)})
      await p.touchscreen.touchStart(280,y)
      for(const x of [260,215,150,90])await p.touchscreen.touchMove(x,y)
      await p.touchscreen.touchEnd()
      await settle()
    }
    await open('08','#play-08-1-nfa')
    const plot=()=>p.evaluate(()=>[document.querySelector('#stage .rail input').value,
      document.querySelector('#stage .walk-player .scene svg').getAttribute('viewBox')])
    await swipe('#stage .scene')
    assert.deepEqual(await plot(),['2','0 0 400 426'])
    await view(844,390);await settle()
    assert.deepEqual(await plot(),['2','0 0 760 404'])
    await view(744,1133);await settle()
    assert.deepEqual(await plot(),['2','0 0 400 426'])
    await view(390,844);await settle()
    await open('08','#play-08-1-dfa')
    await p.waitForSelector('#stage [id="v08-1-dfas-title"]')
    assert.deepEqual(await plot(),['1','0 0 400 426'])
    await open('08','#play-thompson')
    await p.waitForSelector('#stage #demo-thompson')
    await open('08','#play')
    await p.waitForSelector('#stage #demo')
    await open('08','#walk-08-1-dfa')
    await p.waitForSelector('article #demo')
    assert.ok(!await p.$('#stage[open]'))
    await open('13','#play')
    await p.select('#stage .case-picker select','1')
    await swipe('#stage .scene')
    const frame=()=>p.evaluate(()=>[document.querySelector('#stage .case-picker select').value,
      document.querySelector('#demo input').value,document.querySelector('#demo .scene svg').viewBox.baseVal.width<500])
    assert.deepEqual(await frame(),['1','2',true])
    await p.tap('#stage .scene-size');await swipe('#stage .scene')
    assert.deepEqual(await frame(),['1','2',true])
    await view(844,390);await settle()
    assert.deepEqual(await frame(),['1','2',false])
    await view(390,844);await settle()
    assert.deepEqual(await frame(),['1','2',true])
    await p.tap('#stage [data-quit]');await p.waitForSelector('article #demo')
    await p.click('[data-deck]');await swipe('.slide-box')
    assert.equal(await p.$eval('[data-pick]',e=>e.value),'2')
    assert.deepEqual(errors,[])
    console.log(sizes.length+' layouts, '+steps+' portrait steps, navigation, zoom, rotation and swipes passed.')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
