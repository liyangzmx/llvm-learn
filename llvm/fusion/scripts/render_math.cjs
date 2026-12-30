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

// Check the same TeX with the engine used by GitHub, after verifying the Markdown layer.
if(process.argv.includes('--mathjax')){
  require('mathjax').init({loader:{load:['input/tex','output/svg']}}).then(mj=>{
    let errors=0
    for (const [file,line,expr,display] of math) {
      const result=mj.tex2mml(expr,{display})
      if(/<merror\b|data-mjx-error=|mathcolor="red"/.test(result)){
        console.error(file,line,expr,result.slice(0,200)); errors++
      }
    }
    console.log('MathJax '+mj.version+': '+(math.length-errors)+'/'+math.length)
    if(errors)process.exitCode=1
  }).catch(e=>{console.error(e);process.exitCode=1})
}
