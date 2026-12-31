// Inspect local figures without modifying or executing source documents.
const fs = require('node:fs'), path = require('node:path'), {pathToFileURL,fileURLToPath}=require('node:url')
const assert = require('node:assert/strict')
const root=path.join(__dirname,'..')

async function checkGallery(page,files){
  await page.goto(pathToFileURL(path.join(root,'figures.html')).href)
  const images=await page.$$eval('figure img',async imgs=>{
    await Promise.all(imgs.map(img=>img.decode()))
    return imgs.map(img=>img.src.split('/').pop())
  })
  assert.deepEqual(images.sort(),[...files].sort())
  // Individual SVGs may render correctly even if embedding the whole set fails.
  const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true,timeout:90000})
  assert.equal(Buffer.from(pdf.subarray(0,5)).toString(),'%PDF-')
  console.log('Printed '+files.length+' figures together in Chrome')
  for(const url of await page.$$eval('a',links=>links.map(a=>a.href))){
    assert.ok(fs.existsSync(fileURLToPath(url)),url)
  }
  for(const width of [1200,375]){
    await page.setViewport({width,height:850})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'gallery width '+width)
  }
  const visible=()=>page.$$eval('figure:not([hidden])',items=>items.length)
  assert.equal(await visible(),files.length)
  await page.select('#part','02')
  await page.type('#query','第 13 章')
  assert.equal(await visible(),files.filter(name=>name.startsWith('13-')).length)
  await page.click('#gray')
  assert.equal(await page.$eval('figure:not([hidden]) img',img=>getComputedStyle(img).filter),'grayscale(1)')
  await page.select('#part','ex')
  assert.equal(await visible(),0)
  assert.ok(await page.$eval('#print',b=>b.disabled))
  await page.$eval('#query',input=>{input.value='';input.dispatchEvent(new Event('input'))})
  assert.equal(await visible(),1)
  console.log('Gallery links, images, chapter search, filtering, grayscale and viewport checks passed')
}
;(async()=>{
  const browser=await require('puppeteer-core').launch({headless:true,executablePath:process.env.CHROME})
  try {
    const page=await browser.newPage()
    await page.setRequestInterception(true)
    page.on('request',r=>/^(file:|data:|about:)/.test(r.url())?r.continue():r.abort())
    if(process.argv[2]){
      const items=JSON.parse(fs.readFileSync(process.argv[2],'utf8'))
      const prefix=path.join(root,'review','figures')
      await page.goto(pathToFileURL(path.resolve(prefix,'README.md')).href)
      let done=0
      for(let i=0;i<items.length;i+=20){
        const urls=items.slice(i,i+20).map(x=>pathToFileURL(path.resolve(prefix,x.path)).href)
        const count=await page.evaluate(async urls=>{
          const sizes=await Promise.all(urls.map(async url=>{
            const im=new Image(); im.src=url; await im.decode()
            return im.naturalWidth*im.naturalHeight
          }))
          return sizes.filter(x=>x>0).length
        },urls)
        done+=count
      }
      if(done!==items.length) throw Error('decode mismatch')
      console.log('Source bitmaps decoded:',done)
    }
    const assets=path.join(root,'assets')
    const files=fs.readdirSync(assets).filter(x=>x.endsWith('.svg'))
    let count=0, flags=0
    for(const name of files){
      const f=path.join(assets,name)
      const raw=fs.readFileSync(f,'utf8')
      if(/<script|@import|<foreignObject|<image\b|\bonload=/i.test(raw)) throw Error('non-static '+name)
      await page.goto(pathToFileURL(f).href)
      const {num,warnings}=await page.evaluate(async()=>{
        await document.fonts.ready
        const root=document.querySelector('svg')
        const frame=root.getBoundingClientRect()
        const a=[...root.querySelectorAll('text')].map(t=>({s:t.textContent,r:t.getBoundingClientRect()}))
        let warnings=[]
        a.forEach(({r,s},i)=>{
          if (r.left<frame.left-1||r.right>frame.right+1||r.top<frame.top-1||r.bottom>frame.bottom+1)
            warnings.push(['edge',s])
          for(let j=0;j<i;++j){
            const b=a[j].r
            const dx=Math.min(r.right,b.right)-Math.max(r.left,b.left)
            const dy=Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)
            if (dx>1 && dy>1.5)warnings.push(['near',s,a[j].s,Math.round(dx),Math.round(dy)])
          }
        })
        return {num:a.length,warnings}
      })
      count+=num
      if(warnings.length){console.log(name,JSON.stringify(warnings));flags+=warnings.length}
    }
    console.log(files.length+' SVG files, '+count+' text nodes, '+flags+' possible collisions to review')
    if(flags)process.exitCode=1
    await checkGallery(page,files)
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
