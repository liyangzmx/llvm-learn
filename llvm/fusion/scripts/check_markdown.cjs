// Independent CommonMark + tables pass. Math is exercised separately in render_math.cjs.
const fs=require('node:fs'), path=require('node:path'), md=require('markdown-it')({html:true})
const root=path.join(__dirname,'..')
const chapters=fs.readdirSync(root,{recursive:true}).filter(f=>/^\d\d-.*[/\\]\d\d\.md$/.test(f))
if(chapters.length!==59)throw Error('chapter count')
let seen=0,tables=0
for(let f of chapters){
 const s=fs.readFileSync(path.join(root,f),'utf8')
 const html=md.render(s)
 const checks=[
   [(html.match(/<img /g)||[]).length,(s.match(/!\[/g)||[]).length,'images'],
   [(html.match(/<details>/g)||[]).length,1,'answers'],
   [(html.match(/<h1>/g)||[]).length,1,'title'],
   [(html.match(/<table>/g)||[]).length,(s.match(/^\|[\s:|-]*?-{2,}[\s:|-]*\|$/gm)||[]).length,'tables']
 ]
 for(const [actual,expected,label] of checks)if(actual!==expected)throw Error(f+': '+label+' '+actual+' expected '+expected)
 if(/<p>[^<]*\]\(\.\.\//.test(html))throw Error(f+': unparsed link')
 seen+=(html.match(/<img /g)||[]).length
 tables+=(html.match(/<table>/g)||[]).length
}
console.log(chapters.length,'chapters,',seen,'figures,',tables,'tables')
