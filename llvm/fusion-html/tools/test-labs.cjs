// Test each set of inputs offline. First generate a trace without a DOM,
// then replay it through the actual controls. The fixtures below are hand
// computed checkpoints, independent of the traces produced by each lesson.
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs'),{join}=require('node:path')
const {pathToFileURL}=require('node:url'),vm=require('node:vm')
const registry=[...require('./labs.cjs'),['guide',10,'trace-count']]
const root=join(__dirname,'..')
const read=id=>readFileSync(join(root,'assets/labs',id+'.js'),'utf8')
const checks={
  'trace-count':[['second','和为 8，跳过 2 项','read'],['all','和为 8，跳过 2 项','read'],['zero','和为 0，跳过 1 项','read'],['empty','和为 0，跳过 0 项','exit']],
  blocks:[['L','6 块，7 条边','134679'],['X','5 块，6 条边','13469']],
  facts:[['3/both','5、8','d1d2'],['6/both','可能数值','d1d2']],
  liveness:[['xz/x','{a, b, c}','abx'],['z/b','{a, b, c}','ab']],
  lattice:[['infer/0','不动点','x'],['swap/1','长度为 2','y']],
  worklist:[['HLX/s','共取出 6 次','in']],
  dominate:[['T','严格支配 2 个块','EHX'],['P','严格支配 0 个块','EHTLX']],
  natural:[['normal','含 4 个块','yes'],['side','不支配','no']],
  'phi-edge':[['main','返回 8','E'],['empty','返回 0','E']],
  copies:[['cycle/0','8、5、3','save'],['swap/1','8、3','save']],
  'safe-div':[['raw/0','无定义','skip'],['guard/0','返回 0','skip'],['raw/-3','返回 -33','divide']],
  partial:[['single','30、5','C'],['changed','31、5','BC'],['early','30、5','C']],
  sccp:[['a/9','8','A'],['both/9','不能','AB'],['both/7','8','AB']],
  hoist:[['top/empty','零轮',''],['inside/neg','零次',''],['top/mixed','2 次','01']],
  overlap:[['2/4','2、3','23'],['4/4','互不重叠',''],['0/4','0、1、2、3','0123']],
  context:[['merge/split','保守','XY'],['split/split','区分','X'],['split/same','区分','X']],
  bytes:[['1/le','4294967294','4100'],['3/be','00000005','4108']],
  tiles:[['book','选 IP','2'],['slow','选 SAM','4'],['tie','IP 或 X','2']],
  narrow:[['wrap','翻转','7'],['edge','相同','10']],
  issue:[['A/fast','第 6 周期','AC'],['C/slow','第 7 周期','AC'],['A/gap','第 7 周期','AC']],
  color:[['cycle/2','异色',''],['path/2','异色','uz'],['merge/2','不够',''],['merge/3','异色','uzvw']],
  scan:[['6/2','移出的是 a','0'],['12/2','移出的是 c','0'],['12/3','0 个','0']],
  frame:[['slot/8','32 字节','0'],['array/16','48 字节','0']],
  pack:[['123/le','C0、16','1024'],['132/be','17、80','1024'],['033/be','13、C0','0']],
  relocate:[['36/0','32 字节','12'],['36/4096','32 字节','12'],['49/0','48 字节','15']],
  segment:[['120','0x2120','403000'],['180','初值为零','403000'],['300','段外','403000']],
  forward:[['A/BC','64 相遇','copy'],['B/BC','24 相遇','copy'],['U/CB','16 相遇','copy']],
  dispatch:[['Disk/draw/keep','正确到达 Shape.draw','1'],['Disk/score/move','错误指向 Disk.scale','0']],
  demand:[['need/2','1 次，返回 16','wait'],['name/3','3 次，返回 24','wait'],['value/0','1 次，返回 7','eval']],
  generic:[['keep/Bool','α 和 α','β'],['id/Bool','Int 和 Bool','β'],['mono/Bool','冲突','']],
  cache:[['256/2','缺失 5 次','fill'],['272/2','缺失 3 次','fill'],['256/1','缺失 6 次','fill']],
  pipeline:[['2/2','表可行','6'],['2/3','表不可行','7'],['3/3','表可行','7']],
  order:[['row','5、6、11、20','2'],['column','1、1、11、20','2'],['reverse','5、6、11、20','4']],
  lanes:[['7/pair','另加 19，返回 19','0'],['7/4','另加 11，返回 19','4'],['7/2','另加 0，返回 19','6'],['8/pair','另加 0，返回 25','8'],['10/pair','另加 2，返回 27','8'],['10/4','另加 2，返回 27','8'],['10/2','另加 0，返回 27','10'],['3/4','返回 3','0']],
  invalidate:[['remove','改成 A','E'],['bypass','仍为 E','E']],
  evidence:[['typo','su 未声明','4'],['close','缺少 ]','4']],
  branch:[['0/gt','返回 3','no'],['0/ge','返回 3','yes'],['5/gt','返回 8','yes']],
  payoff:[['600/1','打平','18'],['601/1','相差 30 毫秒','18'],['900/2','相差 9000 毫秒','36']],
  cursor:[['ge','位置 2','1'],['gap','位置 1','1']],
  suffix:[['aabb','重复 1 次','0'],['abb','重复 0 次','0'],['abba','拒绝','0']],
  winner:[['mix/IF','ID、EQ、IF','ID'],['mix/ID','ID、EQ、ID','ID']],
  balance:[['pair','匹配成功','1'],['prefix','前缀已经失败','1'],['empty','匹配成功','yes']],
  subtract:[['952','得到 2','9'],['833','得到 2','8']],
  predict:[['v','没有合法接法','err'],['*','乘号','expand'],[')','交回','empty']],
  handle:[['mul','v − (v * v)','shift'],['sub','(v − v) − v','reduce']],
  slr:[['v-v*v','接受','shift'],['v-','状态 4','shift']],
  'repair-bracket':[['zero/1','增量为 -2',')'],['i/1','增量为 0',')']],
}
function cases(id){
  let list=[]
  const context=vm.createContext({window:{stepLab(name,fields,build){
    assert.equal(name,id)
    const combos=fields.reduce((a,[,opts])=>a.flatMap(p=>opts.map(([k])=>[...p,String(k)])),[[]])
    for(const input of combos){
      const frames=build(...input)
      assert.ok(frames.length>=2,id)
      const finish=frames.pop()
      assert.ok(finish.ask&&finish.explain&&!finish.answer)
      for(const f of [...frames,finish]){
        assert.ok(f.board&&!/undefined|NaN|\[object Object\]/.test(f.board),id+' '+input+' '+f.board)
      }
      const answers=frames.map(f=>{
        const values=f.choices.map(([key])=>String(key))
        assert.equal(new Set(values).size,values.length,id+' duplicate choices '+values)
        const selected=[].concat(f.answer)
        assert.ok(f.ask&&f.hint&&f.explain&&selected.every(key=>f.choices.some(o=>o[0]===key)),id+' '+input+' '+f.ask)
        return Array.isArray(f.answer)?selected.map(String):String(f.answer)
      })
      list.push({input,answers,title:finish.ask,end:finish.ask+finish.explain+finish.board})
    }
  }}})
  for(const script of ['paper',id])vm.runInContext(read(script),context,{filename:script+'.js',timeout:3000})
  assert.ok(list.length>1,id+' inputs')
  assert.ok(checks[id],id+' missing checkpoints')
  for(const [key,substring,first] of checks[id]){
    const c=list.find(c=>c.input.join('/')===key)
    assert.ok(c&&c.end.includes(substring),id+' '+key+' '+c?.title+' expected '+substring)
    if(first!==undefined)assert.equal([].concat(c.answers[0]).join(''),first,id+' '+key)
  }
  return list
}
async function test(page,ids=[]){
  let chapters=0,inputs=0,decisions=0
  for(const [n,,id] of registry){
    if(ids.length&&!ids.includes(String(n)))continue
    const plans=cases(id),file=String(n).padStart(2,'0')+'.html'
    inputs+=plans.length
    decisions+=plans.reduce((v,p)=>v+p.answers.length,0)
    chapters++
    if(!page)continue
    await page.goto(pathToFileURL(join(root,file)).href)
    for(const width of [320,390,744,834,1194,1440]){
      await page.setViewport({width,height:844})
      await page.evaluate(async({id,plans})=>{
        await document.fonts.ready
        const lab=document.getElementById(id),get=s=>lab.querySelector(s),all=s=>[...lab.querySelectorAll(s)]
        const state=()=>get('.practice-note').dataset.state
        const check=(ok,msg)=>{if(!ok)throw Error(id+' '+innerWidth+' '+msg+' '+lab.innerText.slice(0,360))}
        const action=k=>get('[data-trial="'+k+'"]')
        const answer=a=>get('[data-response="'+a+'"]')
        const screen=()=>get('.bench-picture').innerHTML
        function fit(){
          for(const e of [lab,...all('button, .bench-picture,.bench-row,.bench-cell')]){
            check(e.scrollWidth<=e.clientWidth+1,'overflow '+e.className+' '+e.innerText.slice(0,40))
          }
        }
        for(const {input,answers,title} of plans){
          all('select').forEach((el,j)=>{el.value=input[j];el.dispatchEvent(new Event('change'))})
          check(!lab.hidden&&action('prev').disabled&&state()==='ready','initial state')
          action('hint').click()
          check(state()==='hint','hint')
          let before
          for(const expected of answers){
            fit()
            before=screen()
            const multi=Array.isArray(expected)
            if(multi){
              const submit=get('[data-verify]')
              if(!expected.length)all('[data-response]')[0].click()
              submit.click()
              check(state()==='wrong'&&before===screen(),'wrong set')
              if(!expected.length)all('[data-response]')[0].click()
              for(const k of expected)answer(k).click()
              fit()
              submit.click()
            }else{
              const wrong=all('[data-response]').find(e=>e.dataset.response!==expected)
              if(wrong){
                wrong.click()
                check(state()==='wrong'&&screen()===before,'wrong answer')
              }
              answer(expected).click()
            }
            check(state()!=='wrong','valid response '+expected)
          }
          fit()
          check(state()==='ok'&&get('.practice-task').textContent===title,'final')
          action('prev').click()
          check(state()==='ready'&&screen()===before,'undo')
          action('reset').click()
          check(action('prev').disabled,'reset')
        }
      },{id,plans})
    }
  }
  console.log({chapters,inputs,decisions,widths:page?6:0})
}
module.exports=test
if(require.main===module)(async()=>{
  const ids=process.argv.slice(2)
  if(!process.env.CHROME)return test(null,ids)
  const browser=await require('puppeteer-core').launch({executablePath:process.env.CHROME})
  try{await test(await browser.newPage(),ids)}finally{await browser.close()}
})()
