// Exercise the built site directly over file://. No network or server is necessary.
const assert=require('node:assert/strict'), fs=require('node:fs'),path=require('node:path')
const {pathToFileURL,fileURLToPath}=require('node:url')
const root=path.resolve(__dirname,'..')
const pages=fs.readdirSync(root).filter(f=>f.endsWith('.html')).sort()
const chapterFiles=pages.filter(f=>/^\d\d\.html$/.test(f))
const totals={pages:pages.length,chapters:chapterFiles.length,math:0,exercises:0,figures:0,cases:0,steps:0,slides:0,demos:0,walks:0,frames:0}
const failures=[], anchors=new Map(),links=[]
const pub=file=>pathToFileURL(path.join(root,file)).href
async function main(){
  require('./check-models.cjs')
  const browser=await require('puppeteer-core').launch({headless:true,executablePath:process.env.CHROME})
  try{
    const p=await browser.newPage()
    p.setDefaultTimeout(5000)
    await p.setRequestInterception(true)
    p.on('request',r=>/^(file:|data:|about:)/.test(r.url())?r.continue():r.abort())
    p.on('requestfailed',r=>failures.push('Resource '+r.url()))
    p.on('pageerror',e=>failures.push(p.url()+': '+e.message))
    const open=async file=>p.goto(pub(file))
    const view=(width,height)=>p.setViewport({width,height})
    for(const f of pages){
      await view(1280,810)
      await open(f)
      const result=await p.evaluate(async()=>{
        await document.fonts.ready
        const all=s=>Array.from(document.querySelectorAll(s))
        return {
          ids:all('[id]').map(el=>el.id),links:all('a[href],img[src],link[href],script[src]').map(el=>el.href||el.src),
          math:all('annotation[encoding="application/x-tex"]').map(el=>el.textContent),
          raw:document.querySelector('article')?.innerText.includes('$`'),
          images:all('article .plate img').length,answers:all('article details summary').length,
          demos:all('article .demo').map(e=>e.id),errors:all('.katex-error').length,
          practices:all('.actions .lab-link').filter(a=>{
            const target=document.getElementById(a.hash.slice(1))
            return target&&!target.hidden&&target.getBoundingClientRect().height>0
          }).length,
          library:all('.practice-index .practice-links a').map(a=>a.getAttribute('href').split('#')[0]),
          walks:all('[data-watch]').length,
          related:all('article a[href]').filter(e=>/^\d\d\.html/.test(e.getAttribute('href'))).length,
          overflow:document.documentElement.scrollWidth-innerWidth
        }
      })
      if(result.overflow>1||result.raw||result.errors)failures.push([f,'desktop',result.overflow,result.raw,result.errors])
      const ids=new Set(result.ids)
      if(result.ids.length!==ids.size)failures.push(f+' duplicate id')
      anchors.set(f,ids);links.push(...result.links)
      totals.math+=result.math.length;totals.figures+=result.images
      if(f==='demos.html')assert.deepEqual(result.library.sort(),chapterFiles)
      if(chapterFiles.includes(f)){
        assert.equal(result.practices,1,f+' practice')
        assert.equal(result.answers,1,f)
        assert.ok(result.related>=2,f+' cross-chapter links')
        const dir=fs.readdirSync(path.join(root,'../fusion')).find(x=>/^\d\d-/.test(x)
          &&fs.existsSync(path.join(root,'../fusion',x,f.replace('.html','.md'))))
        const raw=fs.readFileSync(path.join(root,'../fusion',dir,f.replace('.html','.md')),'utf8')
        // Do not match across adjacent code cells containing the parser end marker.
        const tex=Array.from(raw.matchAll(/\$\x60([^\x60\n|]+)\x60\$|^\x60{3}math\n([\s\S]+?)\n\x60{3}$/gm),
          m=>(m[1]||m[2]).trimEnd())
        assert.deepEqual(result.math,tex,f+' TeX')
        const summary=await p.evaluate(()=>{
          const questions=Array.from(document.querySelectorAll('article [data-solve]'))
          const answers=document.querySelectorAll('article section > details > ol > li')
          if(questions.length!==10||answers.length!==questions.length)throw Error('Unpaired exercise')
          for(const [i,b] of questions.entries()){
            b.click()
            if(b.nextElementSibling.innerHTML!==answers[i].innerHTML)throw Error('Answer '+i)
            b.click()
            if(b.nextElementSibling||b.getAttribute('aria-expanded')!=='false')throw Error('Fold answer')
          }
          document.querySelector('[data-deck]').click()
          const total=+document.querySelector('[data-pick]').max
          const pages=document.querySelector('[data-page]')
          const click=k=>document.querySelector('#stage [data-'+k+']').click()
          const first=pages.textContent
          click('next')
          const second=pages.textContent
          click('prev')
          const works=first===pages.textContent&&first!==second
          click('quit')
          return {total,works,count:questions.length}
        })
        assert.ok(summary.works&&summary.total>3,f)
        totals.slides+=summary.total
        totals.exercises+=summary.count
        assert.ok(result.walks>=2,f+' needs at least two illustrated sequences')
        totals.walks+=result.walks
        if(result.walks){
          for(let i=0;i<result.walks;i++){
            const n=await p.evaluate(i=>{
              const walk=document.querySelectorAll('article .walk')[i]
              const toggle=walk.querySelector('[data-notes]'),notes=walk.querySelector('ol')
              const data=JSON.parse(document.querySelector('#walk-data').textContent).find(w=>'walk-'+w.id===walk.id)
              if(walk.querySelector('img').alt!==data.title)throw Error(walk.id+' text alternative')
              toggle.click()
              if(!notes.offsetHeight)throw Error('Missing explanation')
              toggle.click()
              walk.querySelector('[data-watch]').click()
              const root=document.querySelector('#stage .walk-player')
              const count=+root.querySelector('input').max
              if(count!==notes.children.length)throw Error('Printed step count')
              for(let j=1;j<=count;j++){
                if(!root.querySelector('svg [data-plot]')||+root.querySelector('input').value!==j)throw Error('Diagram step '+j)
                if(root.querySelector('.step-caption>span').textContent!==data.steps[j-1][2])throw Error(walk.id+' wrong note')
                if(j<count)root.querySelector('[data-next]').click()
              }
              root.querySelector('[data-prev]').click()
              if(+root.querySelector('input').value!==count-1)throw Error('Diagram reverse')
              document.querySelector('#stage [data-quit]').click()
              return count
            },i)
            totals.frames+=n
            await p.waitForFunction(()=>!document.querySelector('#stage .walk-player'))
          }
        }
        for(const id of result.demos){
          totals.demos++
          const {cases,steps,issues}=await p.evaluate(id=>{
            const host=document.getElementById(id)
            const el=s=>host.querySelector(s)
            const variants=Array.from(host.querySelectorAll('[data-case]'))
            let steps=0,issues=[]
            const label=()=>el('.step-head strong').textContent+el('.step-caption>span').textContent
            for(const b of variants){
              b.click()
              const n=+el('input').max
              const first=label()
              if(n<2||!el('[data-prev]').disabled||+el('input').value!==1)issues.push('start '+b.textContent)
              for(let i=1;i<=n;i++){
                steps++
                if(!el('.scene svg')||!label()||/undefined|NaN/.test(el('.scene').textContent+label())||+el('input').value!==i)
                  issues.push(b.textContent+' step '+i)
                if(i!==n)el('[data-next]').click()
              }
              if(!el('[data-next]').disabled)issues.push('end '+b.textContent)
              for(let i=1;i<n;i++)el('[data-prev]').click()
              if(+el('input').value!==1||label()!==first)issues.push('reverse '+b.textContent)
            }
            variants[0].click()
            return {cases:variants.length,steps,issues}
          },id)
          totals.cases+=cases;totals.steps+=steps
          if(issues.length)failures.push([f,issues])
          await p.click('#'+id+' .present')
          await p.keyboard.press('ArrowRight')
          assert.equal(await p.$eval('#stage .rail input',el=>el.value),'2',f)
          await p.keyboard.press('ArrowLeft')
          assert.equal(await p.$eval('#stage .rail input',el=>el.value),'1',f)
          await p.keyboard.press('Escape')
          await p.waitForSelector('article #'+id)
        }
      }
      await view(375,812)
      const mobile=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
      if(mobile>1)failures.push([f,'mobile',mobile])
      for(const id of result.demos){
        await p.click('#'+id+' .present')
        const bad=await p.evaluate(()=>{
          const out=[]
          for(const sel of ['#stage','#stage .scene','#stage .demo-ctrl']){
            const el=document.querySelector(sel)
            if(el.scrollWidth-el.clientWidth>1)out.push(sel)
          }
          return out
        })
        if(bad.length)failures.push([f,'mobile demo overflow',bad])
        await p.keyboard.press('Escape')
        await p.waitForSelector('article #'+id)
      }
    }
    for(const l of new Set(links)){
      if(!l.startsWith('file:'))continue
      const u=new URL(l), dest=fileURLToPath(u), file=path.relative(root,dest)
      if(!fs.existsSync(dest)||file.startsWith('..')) failures.push('broken link '+l)
      if(u.hash.startsWith('#play-')&&anchors.get(file)?.has('walk-'+u.hash.slice(6)))continue
      if(u.hash&&!anchors.get(file)?.has(u.hash.slice(1).replace(/^play(?=-|$)/,'demo')))
        failures.push('missing anchor '+l)
    }
    for(const width of [320,390,744,834,1194,1440]){
      await view(width,844);await open('01.html')
      await p.evaluate(()=>{
        const root=document.querySelector('#read-order')
        const find=s=>root.querySelector(s)
        const next=find('[data-order=next]'),prev=find('[data-order=prev]')
        for(const [n,sum,address] of [[0,0,'空指针'],[1,7,'4100'],[4,8,'4112']]){
          find('input[value="'+n+'"]').click()
          if(root.hidden||!prev.disabled||next.disabled)throw Error('Trace start')
          for(let i=0;i<3*n+1;i++){
            if(next.disabled||find('.unsafe'))throw Error('Trace stopped early')
            next.click()
            if(root.scrollWidth>root.clientWidth+1)throw Error('Trace overflow '+innerWidth)
          }
          if(!next.disabled||!find('.unsafe span')?.textContent.includes(address)
            ||!find('.order-traces span').textContent.includes('返回 '+sum))throw Error('Trace end '+n)
          prev.click()
          if(next.disabled||find('.unsafe'))throw Error('Trace rewind')
          find('[data-order=reset]').click()
          if(!prev.disabled)throw Error('Trace reset')
        }
      })
    }
    const numbers=await p.evaluate(()=>{
      document.querySelector('[data-deck]').click()
      const range=document.querySelector('#stage [data-pick]'),out=[]
      for(let i=Math.max(1,range.max-23);i<=+range.max;i++){
        range.value=i
        range.dispatchEvent(new Event('input'))
        const list=document.querySelector('.slide ol')
        if(list?.children.length===1)out.push(list.start)
        const reveal=list?.querySelector('[data-solve]')
        if(reveal){
          reveal.click()
          if(reveal.nextElementSibling.innerHTML!==document.querySelectorAll('article section > details > ol > li')[list.start-1].innerHTML)throw Error('Slide answer')
        }
      }
      document.querySelector('#stage [data-quit]').click()
      return out
    })
    assert.deepEqual(numbers,Array.from({length:20},(_,i)=>i%10+1))
    for(const width of [320,390,744,834,1194,1440]){
      await view(width,844);await open('07.html')
      await p.evaluate(()=>{
        const root=document.querySelector('#subsets')
        const get=s=>root.querySelector(s)
        const click=s=>get(s).click()
        const action=a=>click('[data-step='+a+']')
        const choose=s=>click('[data-pick-node="'+s+'"]')
        const rows=()=>Array.from(root.querySelectorAll('tbody tr'),r=>r.textContent).join(' ')
        const check=(ok,label)=>{if(!ok)throw Error('DFA '+label+' '+rows())}
        check(!root.hidden,'missing widget')
        action('next')
        check(get('.subset-note').textContent.includes('明确'),'empty answer')
        choose('u');action('next')
        check(get('.subset-note').textContent.includes('漏'),'missed epsilon')
        choose('w');action('next')
        check(get('.subset-note').textContent.includes('多选'),'extra node')
        action('help')
        check(root.querySelectorAll('path.mark').length===2,'epsilon edges')
        for(const [back,stay,answers,expected] of [
          [false,false,['','','',''],'R{w,z}X是 X∅X否'],
          [true,false,['u','uv'],'R{w,z}P是'],
          [false,true,['w','wz'],'R{w,z}R是'],
          [true,true,['uw','uvwz','uw','uvwz'],'R{w,z}T是 T{u,v,w,z}T是']
        ]){
          action('reset')
          for(const [name,flag] of [['back',back],['stay',stay]]){
            const option=get('[name='+name+']')
            if(option.checked!==flag)option.click()
          }
          for(const answer of ['uv','w','wz',...answers]){
            if(!answer)choose('')
            for(const c of answer)choose(c)
            action('next')
            check(root.scrollWidth<=root.clientWidth+1,'overflow '+innerWidth)
          }
          check(rows()==='P{u,v}R否 '+expected,'result')
          for(let i=0;i<8;i++){
            const accepted=stay?i>0:back?i%2===1:i===1
            check(get('.subset-task').textContent.includes(i+' 个 a')&&
              get('.subset-task').textContent.includes(accepted?'接受':'拒绝'),'run '+i)
            action('next')
          }
          action('prev')
          check(get('.subset-task').textContent.includes('7 个 a'),'step back')
          action('help');action('prev')
          check(!get('.subset-choices').hidden&&rows().includes('？'),'resume construction')
        }
      })
    }
    for(const width of [320,390,744,834,1194,1440]){
      await view(width,844);await open('15.html')
      await p.evaluate(()=>{
        const lab=document.getElementById('fold')
        const get=s=>lab.querySelector(s)
        const button=i=>get('.practice-choices').children[i]
        const check=(ok,reason)=>{if(!ok)throw Error('Tree '+reason+' at '+innerWidth)}
        for(const [example,ids] of [['a+b','1231234'],['b+a','1232145'],['a-b','1231245']]){
          get('select').value=example
          get('select').dispatchEvent(new Event('change'))
          check(!lab.hidden&&get('[data-trial=prev]').disabled,'start')
          for(let i=0;i<ids.length;i++){
            check(get('.fold-tree .here text').textContent.startsWith('t'+(i+1)),'order')
            if(i){
              button(+ids[i]===1?1:0).click()
              check(get('.practice-note').innerText.includes(+ids[i]===1?'记录':'当前要找')||
                get('.practice-note').innerText.includes('登记'),'feedback')
              get('[data-trial=hint]').click()
            }
            button(+ids[i]-1).click()
            check(lab.scrollWidth<=lab.clientWidth+1,'overflow')
          }
          button(0).click()
          check(get('.practice-note').textContent.includes('t3'),'bad position')
          button(2).click()
          check(get('.practice-task').textContent.includes('[8,9)')&&
                get('.practice-task').textContent.includes(ids[6]+' 个结构号'),'end')
          check(!!get('.fold-tree .shared')===(ids[6]==='4'),'ordered key')
          get('[data-trial=prev]').click()
          get('[data-trial=prev]').click()
          check(get('.practice-task').innerText.includes('Mul(3,'+ids[5]+')'),'undo')
          get('[data-trial=reset]').click()
          check(get('[data-trial=prev]').disabled,'reset')
        }
      })
    }
    for(const width of [320,390,744,834,1194,1440]){
      await view(width,844);await open('16.html')
      await p.evaluate(()=>{
        const lab=document.getElementById('attributes')
        const get=s=>lab.querySelector(s)
        const cell=k=>get('[data-attr='+k+']')
        const value=k=>cell(k).firstElementChild.textContent
        const pick=keys=>{for(const k of keys)cell(k).click()}
        const action=name=>get('[data-trial='+name+']').click()
        const order=()=>get('.attr-order div').textContent
        const message=()=>get('.practice-note').textContent
        const check=(ok,why)=>{if(!ok)throw Error('Attributes '+why+' at '+innerWidth+' '+order()+' '+message())}
        const fits=()=>check([lab,...lab.querySelectorAll('button')].every(el=>
          el.scrollWidth<=el.clientWidth+1),'overflow')
        const change=example=>{
          get('select').value=example
          get('select').dispatchEvent(new Event('change'))
          check(!order()&&get('[data-trial=prev]').disabled&&value('E')==='E = ?','switch')
        }
        check(!lab.hidden&&lab.querySelectorAll('[data-attr]').length===7,'mount')
        change('12-15-4')
        pick('D')
        check(!order()&&message().includes('A、B')&&value('D')==='D = ?','two missing')
        fits()
        pick('BBAD')
        check(order()==='BAD'&&value('D')==='D = −3','no duplicates')
        pick('E')
        check(order()==='BAD'&&message().includes('还缺 C')&&cell('C').dataset.mark==='missing','one missing')
        action('hint')
        check(order()==='BAD'&&message().includes('C、F')&&cell('F').dataset.mark==='ready','hint')
        pick('F')
        action('prev')
        check(order()==='BAD'&&value('F')==='F = ?'&&!cell('C').dataset.mark,'undo')
        pick('CEG')
        check(order()==='BADCE'&&message().includes('还缺 F'),'count blocked')
        pick('FG')
        check(order()==='BADCEFG'&&value('E')==='E = −7'&&value('G')==='G = 2','first result')
        check(get('[data-trial=hint]').disabled&&get('.practice-task').textContent.includes('2 次'),'done')
        fits()
        action('prev')
        check(order()==='BADCEF'&&value('G')==='G = ?'&&!get('[data-trial=hint]').disabled,'resume')
        change('12-10-9')
        pick('CABDF')
        check(value('D')==='D = 2'&&value('F')==='F = 0','zero is known')
        pick('G')
        check(order()==='CABDF'&&message().includes('还缺 E'),'still waiting')
        pick('EG')
        check(order()==='CABDFEG'&&value('E')==='E = −7'&&value('G')==='G = 1','second result')
        fits()
        action('reset')
        check(!order()&&get('[data-trial=prev]').disabled&&value('F')==='F = ?','reset')
        pick('B')
        check(value('B')==='B = 10','reset retains expression')
        change('12-15-4')
        fits()
      })
    }
    for(const width of [320,390,744,834,1194,1440]){
      await view(width,844);await open('17.html')
      await p.evaluate(()=>{
        const lab=document.getElementById('versions')
        const get=s=>lab.querySelector(s),note=()=>get('.practice-note')
        const assert=(ok,why)=>{if(!ok)throw Error('Versions '+why+' at '+innerWidth)}
        const card=k=>get('[data-card='+k+']')
        const pick=k=>card(k).click()
        const look=k=>get('[data-lookup='+k+']')
        const action=k=>get('[data-trial='+k+']').click()
        const cells=k=>Array.from(look(k).closest('tr').cells,c=>c.textContent)
        const check=state=>{
          action('check')
          assert(note().dataset.state===state,'check '+note().textContent)
          assert(lab.scrollWidth<=lab.clientWidth+1,'overflow')
        }
        const old={a:'A₀ · 2',m:'M · 1',z:'Z · 3'}
        assert(!lab.hidden&&get('select').value==='a','start')
        for(const [target,newDecl] of [['a','A₁'],['z','Z₁'],['m','M₁']]){
          get('select').value=target
          get('select').dispatchEvent(new Event('change'))
          assert(get('[data-trial=prev]').disabled,'clear history')
          for(const k of 'maz')assert(cells(k)[2]===old[k],'initial table '+k)
          check('error')
          assert(note().textContent.includes('共用'),'missing target')
          action('hint')
          assert(note().textContent.includes(newDecl),'hint')
          const other=target==='a'?'z':'a'
          pick(target)
          if(target!=='m'){
            check('error')
            assert(cells(target)[2]===old[target]&&note().textContent.includes('接上'),'unreachable leaf')
            action('hint')
            assert(note().textContent.includes('根 m'),'root hint')
            pick('m')
          }
          check('ok')
          pick(other)
          check('error')
          assert(note().textContent.includes('少做'),'extra copy')
          action('prev')
          check('ok')
          for(const k of 'maz'){
            const answer=k===target?newDecl+' · 4':k==='m'?'M · 5':old[k]
            assert(cells(k)[1]===old[k]&&cells(k)[2]===answer,'lookup '+target+'/'+k)
            look(k).click()
            assert(look(k).getAttribute('aria-pressed')==='true','route '+k)
            const path=get('.versions-route').children[1].textContent
            assert(path.endsWith(answer.slice(-1)),'path '+path)
          }
          action('prev')
          check('error')
          assert(cells(target)[2]===old[target],'undo')
          action('reset')
          assert(get('select').value===target&&get('[data-trial=prev]').disabled,'reset')
          pick(other)
          pick(other)
          assert(card(other).getAttribute('aria-pressed')==='false','toggle')
          action('prev')
          assert(card(other).getAttribute('aria-pressed')==='true','undo toggle')
        }
        action('reset')
        for(const b of lab.querySelectorAll('select,button')){
          const r=b.getBoundingClientRect()
          assert(r.height>=44&&r.width>=44,'touch size '+b.textContent)
        }
      })
    }
    for(const width of [320,390,744,834,1194,1440]){
      await view(width,844);await open('18.html')
      await p.evaluate(()=>{
        const lab=document.getElementById('unify'),get=s=>lab.querySelector(s)
        const eq=()=>get('.unify-equations'),known=()=>get('.unify-known').textContent
        const result=()=>get('.practice-note').dataset.state
        const check=(ok,why)=>{if(!ok)throw Error('Unification '+why+' at '+innerWidth+' '+eq().textContent)}
        const choose=i=>eq().children[i].click()
        const action=name=>get('[data-trial='+name+']').click()
        const go=rule=>{
          get('[data-rule='+rule+']').click()
          check(lab.scrollWidth<=lab.clientWidth+1,'overflow')
        }
        const change=value=>{
          get('select').value=value
          get('select').dispatchEvent(new Event('change'))
          check(!lab.hidden&&get('[data-trial=prev]').disabled,'mount')
        }
        change('read')
        go('drop')
        check(result()==='wrong'&&eq().children.length===2,'reject wrong action')
        action('hint')
        go('bind');go('bind')
        check(known()==='α ↦ P(I)β ↦ I'&&result()==='ok','update previous')
        action('prev')
        check(known()==='α ↦ P(β)'&&eq().textContent==='β = I','undo')
        action('reset')
        choose(1);go('bind')
        check(eq().textContent==='α = P(I)','update pending')
        go('bind')
        check(known()==='β ↦ Iα ↦ P(I)'&&result()==='ok','reverse order')
        for(const order of [0,1]){
          change('cycle');choose(order);go('bind')
          check(eq().textContent===(order?'α = P(α)':'β = P(β)'),'indirect occurrence')
          go('bind');check(result()==='wrong','no recursive binding')
          go('occurs');check(result()==='reject','occurs check')
          action('prev');check(!get('.practice-choices').hidden,'undo failure')
          change('peel')
          if(order){choose(1);go('bind');go('peel')}
          else{go('peel');go('bind')}
          go('clash');check(result()==='reject','constructors clash')
          change('free');choose(order);go('bind');go('drop')
          check(result()==='ok'&&get('.unify-known').children.length===1,'free variable')
        }
        for(const [first,second] of [[0,0],[0,1],[1,0],[1,1],[2,0],[2,1]]){
          change('chain');choose(first);go('bind');choose(second);go('bind');go('bind')
          check(result()==='ok'&&known().includes('γ ↦ P(P(I))')&&known().includes('α ↦ P(I)')&&known().includes('β ↦ I'),'chain')
        }
      })
    }
    await require('./test-demos.cjs')(p,open)
    await require('./test-workbench.cjs')(p)
    await require('./test-labs.cjs')(p)
    await view(390,844);await open('44.html')
    const outcomes=await p.evaluate(()=>{
      const task=document.querySelector('#assign')
      const [s,v]=task.querySelectorAll('input')
      const buttons=Array.from(task.querySelectorAll('button'))
      const rows=[]
      for(const keepS of [false,true])for(const keepV of [false,true]){
        if(s.checked!==keepS)s.click()
        if(v.checked!==keepV)v.click()
        rows.push(buttons.map(b=>{
          b.click()
          return task.querySelector('[role=status]').dataset.state==='ok'
        }))
      }
      return rows
    })
    assert.deepEqual(outcomes,[
      [true,true,false,false],[true,false,false,false],
      [false,true,false,false],[false,false,false,true]
    ])
    await view(1280,800);await open('index.html')
    await p.click('[data-cover="1"]');await p.click('[data-cover="1"]')
    assert.equal(await p.$eval('.root text',e=>e.textContent),'11')
    await p.keyboard.press('/');await p.type('#search input','第 32 章')
    assert.ok((await p.$eval('#results a',e=>e.href)).includes('32.html'))
    await p.keyboard.press('Escape')
    await p.goto(pub('07.html')+'#play')
    if(await p.evaluate(()=>document.fullscreenEnabled)){
      await p.click('#stage [data-full]')
      await p.waitForFunction(()=>!!document.fullscreenElement)
      await p.click('#stage [data-full]')
      await p.waitForFunction(()=>!document.fullscreenElement)
    }
    await p.select('#stage [data-speed]','1400')
    await p.click('#stage [data-run]')
    await p.waitForFunction(()=>+document.querySelector('#stage .rail input').value>1)
    await p.click('#stage [data-run]');await p.keyboard.press('Escape')
    await p.waitForSelector('article #demo')
    await open('figures.html')
    await p.type('.gallery-tools input[type=search]','57')
    assert.equal((await p.$$('figure:not([hidden])')).length,(await p.$$('figure[data-ch="57"]')).length)
    await p.click('figure:not([hidden]) button')
    assert.ok(await p.$('#zoom[open] img'))
    console.log(totals)
    assert.equal(totals.chapters,59);assert.equal(totals.figures,87+totals.walks)
    const catalogue=require('./demos.cjs').catalogue()
    assert.equal(totals.demos,catalogue.length)
    assert.equal(totals.steps,catalogue.reduce((n,d)=>n+d.steps,0))
    assert.deepEqual(failures,[])
    console.log('Offline navigation, decks, replay, search, images, phone layout and all demo steps passed.')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
