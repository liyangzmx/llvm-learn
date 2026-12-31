// Replay each puzzle using expected results independent of the browser code.
// This also runs by itself to make changes to a single chapter quick to test.
const {pathToFileURL}=require('node:url')
const path=require('node:path')
async function exercise(page,chapter,run){
  await page.goto(pathToFileURL(path.join(__dirname,'..',chapter+'.html')).href)
  for(const width of [320,390,744,834,1194,1440]){
    await page.setViewport({width,height:844})
    await page.evaluate(async()=>{
      await document.fonts.ready
      const lab=document.querySelector('.workbench'),get=s=>lab.querySelector(s)
      const fields=Array.from(lab.querySelectorAll('select'))
      const pick=k=>get('[data-response="'+k+'"]'),action=k=>get('[data-trial="'+k+'"]')
      const note=get('.practice-note'),panel=get('.bench-picture')
      const state=()=>note.dataset.state
      const check=(v,m)=>{if(!v)throw Error(location.pathname+' '+innerWidth+' '+m+' '+lab.innerText)}
      function fits(){
        check(!lab.hidden&&lab.scrollWidth<=lab.clientWidth+1,'layout')
        for(const el of lab.querySelectorAll('button,.bench-cell,.bench-row,.bench-picture')){
          check(el.scrollWidth<=el.clientWidth+1,'overflow')
        }
      }
      function setup(...values){
        values.forEach((v,i)=>{
          fields[i].value=String(v)
          check(fields[i].selectedIndex>=0,'option '+v)
          fields[i].dispatchEvent(new Event('change'))
        })
        check(action('prev').disabled&&state()==='ready','reset')
        action('hint').click()
        check(state()==='hint'&&note.textContent,'hint')
        fits()
      }
      function go(k){
        const before=panel.innerHTML
        const wrong=Array.from(lab.querySelectorAll('[data-response]')).find(b=>b.dataset.response!==String(k))
        if(wrong){
          wrong.click()
          check(state()==='wrong'&&note.textContent&&panel.innerHTML===before,'wrong '+k)
        }
        check(pick(k),'missing '+k)
        pick(k).click()
        check(state()!=='wrong','answer '+k)
        fits()
      }
      function finish(text){
        check(state()==='ok'&&lab.innerText.includes(text)&&action('hint').disabled,'expected '+text)
        check(!action('prev').disabled,'back')
        action('prev').click()
        check(state()==='ready','undo')
        action('reset').click()
        check(action('prev').disabled,'restart')
      }
      window.labTest={setup,go,finish,check,lab,get}
    })
    await page.evaluate(run)
  }
}
async function test(page){
  await exercise(page,19,()=>{
    const {setup,go,finish,check,lab}=window.labTest
    for(const i of [0,1,2,3,4])for(const j of [-1,2,3]){
      setup(i,j);go('test');go(i===4?-1:4096+4*i)
      if(i<4)go(i===0||i===3)
      if(i===0||i===3)go(i===j?'address':'both')
      check(lab.innerText.includes('原写法已读 '+[2,1,1,2,0][i]+' 次'),'reads')
      finish('sum = '+(i===0?6:i===3?(j===3?12:8):3))
    }
  })
  await exercise(page,20,()=>{
    const {setup,go,finish}=window.labTest
    for(const a of [2,3])for(const [mode,answers] of Object.entries({
      same:[3,3,4],inc:[3,4,5,6,7],copy:[3,2,4,5],back:[3,4,5,6,7,8]
    })){
      setup(mode,a)
      answers.forEach(go)
      const u=a+3,v=mode==='inc'?a+4:mode==='copy'?6:u
      finish('z = '+u+' × '+v+' = '+u*v)
    }
  })
  await exercise(page,21,()=>{
    const {setup,go,finish,check,get}=window.labTest
    for(const i of [0,1,2,3,4])for(const force of [0,1]){
      setup(i,force)
      ;[2,5,5,7,7,8].forEach(go)
      const positive=i===0||i===3
      const seq=i===4?[1,5]:positive?[2,3]:[2,3,4,5]
      if(positive||force)seq.push(7)
      else seq.push(6)
      seq.push(8)
      seq.forEach(go)
      check(get('.bench-picture').innerText.includes([0,...seq].join(' → ')),'path')
      check(get('.patch-list svg').children.length===6,'patches')
      finish('读数组 '+(i===4?0:1)+' 次')
    }
    setup(4,1)
    ;[2,5,5,7,7,8,1,5,7,8].forEach(go)
    const f=get('select')
    f.value='3'
    f.dispatchEvent(new Event('change'))
    ;[2,3,7,8].forEach(go)
    finish('执行动作，读数组 1 次')
  })
  await exercise(page,22,()=>{
    const {setup,go,finish}=window.labTest
    for(const [key,steps] of Object.entries({
      tvc:[0,4,8,12,4124],tcv:[0,2,4,8,4116],vct:[0,4,6,8,4112],
      ctv:[0,2,4,8,4116],vtc:[0,4,6,8,4112],cvt:[0,4,8,12,4124]
    })){
      setup(key)
      steps.forEach(go)
      finish('填充 '+(steps[3]-7)+' 字节')
    }
  })
  await exercise(page,23,()=>{
    const {setup,go,finish,lab,check}=window.labTest
    for(const n of [0,1,2,3,4]){
      setup(n)
      for(let k=1;k<=n;k++){
        go(4096-k*16)
        go('enter')
      }
      check(lab.innerText.includes('已用 '+16*n+' 字节'),'watermark')
      go('ret')
      for(let k=1;k<=n;k++){
        go('slots')
        go('sum')
      }
      finish('triangular('+n+') = '+(n*(n+1)/2)+'，回到 M')
    }
  })
  await exercise(page,24,()=>{
    const {setup,go,finish,lab,check}=window.labTest
    for(const [bindings,answers] of Object.entries({
      share:[[1,2,2,10],[1,11,1,11],[0,11,1,11,1]],
      copy:[[1,2,0,10],[1,11,0,11],[0,11,1,11,0]],
      mixed:[[1,2,10,10],[1,11,11,11],[10,11,1,11,11]]
    }))for(const [i,order] of ['aa','ab','ba'].entries()){
      setup(bindings,order)
      const key={share:'A',copy:'C',mixed:'B'}[bindings]
      const seq=['AA'+key+'B','AB'+key+'B',key+'BAB'+key][i]
      answers[i].forEach((v,j)=>{go(seq[j]);go(v)})
      if(bindings!=='share')check(lab.innerText.includes('第 '+(i===2?(bindings==='copy'?5:1):3)+' 次调用'),'first difference')
      finish(answers[i].join('、'))
    }
  })
  await exercise(page,'guide',()=>{
    const {setup,go,finish,check,get}=window.labTest
    for(const seed of [0,10])for(const [mode,[calls,total,result]] of Object.entries({
      normal:[2,52,68],swap:[2,52,88],extra:[3,77,134],skip:[0,0,0]
    })){
      setup(seed,mode)
      for(let k=0;k<14;k++)go('next')
      check(get('.bench-picture').innerText.includes('存入 '+calls+' 次'),'deposit count')
      finish('total = '+(total+seed)+'，返回 '+(result+seed*calls))
    }
  })
}
module.exports=test
if(require.main===module)(async()=>{
  const browser=await require('puppeteer-core').launch({executablePath:process.env.CHROME})
  try{await test(await browser.newPage());console.log('Part IV exercises passed at six widths')}
  finally{await browser.close()}
})()
