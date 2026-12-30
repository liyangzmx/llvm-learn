// Pipe the JSON output of survey.py through KaTeX, without evaluating macros as HTML.
const fs=require('node:fs'), katex=require('katex')
const items=JSON.parse(fs.readFileSync(process.argv[2],'utf8'))
const manifest=require('../review/coverage/manifest.json')
let hits=new Map()
for(const [id,n,expr,displayMode] of items){
  try{katex.renderToString(expr,{displayMode,strict:'ignore',trust:false,throwOnError:true,output:'mathml'})}
  catch(e){
    const k=id+'-'+n
    if(!hits.has(k)) hits.set(k,[id,n,new Set()])
    const reason=String(e.message).replace(/^KaTeX parse error: /,'').split(/ at position| at end|:[\s]/)[0]
    hits.get(k)[2].add(reason.replace(/[^a-zA-Z0-9 ,.'-]/g,'').slice(0,60))
  }
}
const log=['# 原书数学排版复查队列','','[来源索引](README.md)','','KaTeX '+katex.version+' 尝试解析 '+items.length+' 段候选。以下 '+hits.size+' 个源位置至少有一段未通过。按行合并，同一行可能有多个错误。这里只报告解析器诊断，需对照原文判断截断、非数学美元符、方言或转写问题。通过也不能证明符号、方向和结论正确。','','| 来源 | 解析提示 |','|---|---|']
for(const [id,n,errors] of hits.values()){
  const name=manifest.find(x=>x.id===id).path
  log.push('| ['+id+' · '+n+'](../../../'+name+'#L'+n+') | '+[...errors].join(' / ')+' |')
}
fs.writeFileSync(__dirname+'/../review/coverage/formulas.md',log.join('\n')+'\n')
console.log(log[4])
