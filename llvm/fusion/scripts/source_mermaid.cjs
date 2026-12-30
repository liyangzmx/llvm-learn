// Syntax diagnostics only. Do not load, render or follow URLs from original Markdown.
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'..')
const files=require('../review/coverage/manifest.json')
const entries=[]
for (const f of files) {
  const s=fs.readFileSync(path.resolve(root,'..',f.path),'utf8')
  for (const m of s.matchAll(/^\s*\x60\x60\x60mermaid[ \t]*\n([\s\S]*?)^\s*\x60\x60\x60\s*$/gm)) {
    const offset=m.index+m[0].indexOf('\x60')
    entries.push([f.id,f.path,s.slice(0,offset).split('\n').length,m[1]])
  }
}
;(async()=>{
  const browser=await require('puppeteer-core').launch({executablePath:process.env.CHROME,headless:true})
  try {
    const page=await browser.newPage()
    await page.setRequestInterception(true)
    page.on('request',r=>r.abort())
    await page.addScriptTag({path:path.join(path.dirname(require.resolve('mermaid')),'mermaid.min.js')})
    const results=await page.evaluate(async entries=>{
      mermaid.initialize({startOnLoad:false,securityLevel:'strict'})
      const errors=[]
      for (let [key,file,n,src] of entries){
        try { await mermaid.parse(src) }
        catch(e) { errors.push([key,file,n,String(e.message).split('\n')[0].replace(/[^a-zA-Z 0-9-]/g,'').slice(0,80).trim()]) }
      }
      return errors
    },entries)
    const doc=['# 原书转写图的语法检查','','[原始图表](README.md) · [前端 12 图](front-review.md) · [程序分析 11 图](analysis-review.md) · [运行时与后端 14 图](backend-review.md)','','取与[分章校读清单](../coverage/manifest.json)相同的 46 份文件。使用 Mermaid 11.12.0 的严格模式，仅解析代码围栏中的图定义。统计不包括 HTML 表格、纯位图和另存的旧稿。','',
      '| 分组 | 图定义 | 语法未通过 |','|---|---:|---:|']
    for (let [k,title] of [['虎','虎书'],['龙','龙书'],['码','CodeGen 校订稿']]){
      doc.push('| '+title+' | '+entries.filter(t=>t[0].startsWith(k)).length+' | '+results.filter(t=>t[0].startsWith(k)).length+' |')
    }
    doc.push('','总数 '+entries.length+'，需核对语法的位置 '+results.length+'。如果一张图把回边画成了普通边，解析器仍可能接受，必须结合原图和算例检查。自动转绘图未直接复制到新书。','')
    for(const [id,file,n,msg] of results)doc.push('- ['+id+'，第 '+n+' 行](../../../'+file+'#L'+n+')　'+(msg||'解析失败'))
    fs.writeFileSync(root+'/review/figures/mermaid.md',doc.join('\n')+'\n')
    console.log(entries.length,results.length)
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
