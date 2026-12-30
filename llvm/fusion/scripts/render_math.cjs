// Run after check_book.py. Node with katex, optional puppeteer-core and mermaid.
const fs=require('node:fs'), path=require('node:path'), katex=require('katex')
const {math,graphs}=JSON.parse(fs.readFileSync(process.argv[2],'utf8'))
let failed=0
for (const [file,line,expr,displayMode] of math) {
  try { katex.renderToString(expr,{displayMode,strict:'ignore',throwOnError:true,trust:false}) }
  catch(e) {console.error(file,line,e.message);failed++}
}
console.log('KaTeX '+katex.version+': '+(math.length-failed)+'/'+math.length)
if(failed)process.exitCode=1
if(process.env.CHROME && graphs.length) {
  (async()=>{
    const browser=await require('puppeteer-core').launch({executablePath:process.env.CHROME,headless:true})
    try {
      const page=await browser.newPage()
      const script=path.join(path.dirname(require.resolve('mermaid')),'mermaid.min.js')
      await page.addScriptTag({path:script})
      for (const [file,line,code] of graphs){
        await page.evaluate(async input=>{
          mermaid.initialize({startOnLoad:false,securityLevel:'strict'})
          const {svg}=await mermaid.render('bookGraph',input)
          if(!svg.includes('<svg'))throw Error('No SVG')
        },code)
        console.log(file,line,'Mermaid rendered')
      }
    } finally {await browser.close()}
  })().catch(e=>{console.error(e);process.exitCode=1})
}
