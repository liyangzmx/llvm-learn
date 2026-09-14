// Uses an explicitly supplied local Mermaid ESM bundle and Playwright runtime.
// All browser requests are fulfilled from local assets; no HTTP server/network.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const assets = process.env.MERMAID_ASSET_DIR;
const entry = process.env.MERMAID_ENTRY;
if (!assets || !entry) throw new Error('Set MERMAID_ASSET_DIR and MERMAID_ENTRY for a local ESM bundle.');
function markdown(dir) {
  return fs.readdirSync(dir, {withFileTypes:true}).flatMap(e =>
    e.isDirectory() ? markdown(path.join(dir,e.name)) : e.name.endsWith('.md') ? [path.join(dir,e.name)] : []);
}
(async () => {
  const cases=[];
  for(const file of markdown(root).sort()) {
    const text=fs.readFileSync(file,'utf8');
    for(const m of text.matchAll(/^```mermaid\s*\n([\s\S]*?)^```/gm))
      cases.push({file:path.relative(root,file),line:text.slice(0,m.index).split('\n').length,
        source:m[1],sha256:crypto.createHash('sha256').update(m[1]).digest('hex')});
  }
  const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  await page.route('**/*', async route => {
    const url=new URL(route.request().url());
    if(url.pathname.startsWith('/assets/')) {
      const f=path.resolve(assets,'.'+url.pathname.slice('/assets'.length));
      if(!f.startsWith(path.resolve(assets)+path.sep)) throw new Error('Invalid asset path');
      await route.fulfill({path:f,contentType:f.endsWith('.css')?'text/css':f.endsWith('.woff2')?'font/woff2':'application/javascript'});
    } else await route.fulfill({body:'<html><body><div id="view"></div></body></html>',contentType:'text/html'});
  });
  await page.goto('http://fusion.test/');
  const version=await page.evaluate(async entry => {
    const module=await import('/assets/'+entry);
    // The local Gradio distribution re-exports Mermaid under b5.default.
    window.mm=module.default || module.b5?.default;
    if(!window.mm?.render) throw new Error('Bundle does not expose Mermaid API');
    window.mm.initialize({startOnLoad:false,securityLevel:'strict',theme:'default',fontFamily:'Arial, PingFang SC, sans-serif'});
    return module.K?.version || 'not-exported';
  },entry);
  const results=[];
  const dir=process.env.MERMAID_OUTPUT || '/tmp/mlir-fusion-mermaid';
  fs.mkdirSync(dir,{recursive:true});
  for(let i=0;i<cases.length;i++) {
    const c=cases[i];
    const result=await page.evaluate(async ({source,id}) => {
      try {
        await window.mm.parse(source);
        const {svg}=await window.mm.render('fusion'+id,source);
        document.getElementById('view').innerHTML=svg;
        const el=document.querySelector('svg');
        return {passed:true,svg,viewBox:el.getAttribute('viewBox')};
      }catch(e){return {passed:false,error:String(e)}}
    },{source:c.source,id:i});
    if(result.passed) {
      fs.writeFileSync(path.join(dir,i+'.svg'),result.svg);delete result.svg;
      if(/README.md$|25-triton|20-transform|22-nvgpu/.test(c.file))
        await page.screenshot({path:path.join(dir,i+'.png'),fullPage:true});
    } else console.log('FAIL',c.file,c.line,result.error);
    results.push({...c,source:undefined,...result});
  }
  await browser.close();
  const report={version,checks:results.length,passed:results.every(r=>r.passed),cases:results,
    scope:'Every Mermaid block parsed and rendered to SVG using local bundled Mermaid and Chromium; no semantic proof.'};
  fs.writeFileSync(path.join(root,'review/mermaid.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({version,count:results.length,passed:report.passed}));
  process.exitCode=report.passed?0:1;
})().catch(e=>{console.error(e);process.exitCode=1;});
