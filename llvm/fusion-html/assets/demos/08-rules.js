(() => {
  'use strict'
  const {step,text,box,cells,arrow}=window.demoArt
  function lex(source){
    if(!/^[a-z=]{1,8}$/.test(source))throw Error('请输入 1 至 8 个小写英文字母或等号。')
    const steps=[],words=[],names=['IF','ID','='],spelling=['if','[a-z]+','=']
    const chars=[...source]
    let start=0,end=0,best=null
    function show(title,note,seen=[],cursor=-1){
      const tones=chars.map((_,j)=>j===cursor?'hot':j<start?'ok':j<end?'':'dim')
      let x=6
      const tokens=words.map(([kind,len])=>{
        const w=348*len/chars.length
        const svg=box(x,190,w-4,38,kind,'ok',16)
        x+=w
        return svg
      }).join('')
      const tape=text(180,20,'从偏移 '+start+' 开始试读',17,'teal')+cells(6,49,344,44,chars,tones)+
        text(180,125,best?'最近成功　'+best.kind+' ['+start+', '+end+')':'还没有候选',17,'muted')+
        text(180,165,'已交出的词，按长度占格',16)+tokens
      const result=text(180,19,'规则优先级从上到下',17,'teal')+names.map((name,j)=>{
        const s=seen[j]||'待命'
        return box(4,48+54*j,135,40,name+'　'+spelling[j],'',16)+arrow(139,68+54*j,176,68+54*j)+
          box(176,48+54*j,176,40,s,s==='成功'?'hot':s==='淘汰'?'dim':'',17)
      }).join('')+text(180,230,best?'胜出　'+best.kind+'　长度 '+(end-start):'先比长度，再比次序',18,'teal')
      steps.push(step(title,note,tape,result))
    }
    show('三条规则从同一位置出发','第一条只认 if，第二条认一个或多个小写字母，第三条认等号。方括号左端包含起点，右端不含终点。')
    while(start<source.length){
      for(let j=start;j<source.length;j++){
        const p=source.slice(start,j+1)
        const statuses=[p==='if'?'成功':p==='i'?'等 f':'淘汰',/^[a-z]+$/.test(p)?'成功':'淘汰',p==='='?'成功':'淘汰']
        const win=statuses.indexOf('成功')
        if(win<0){
          show('试读 '+source[j]+'，三路都停了','不要把最后试读的字符并入当前词。退到最近成功的右端点，下一个词会从这里重新开始。',statuses,j)
          break
        }
        const prev=best?.kind
        end=j+1
        best={kind:names[win]}
        show('读到 '+p+'，暂记 '+best.kind,win===0?'IF 和 ID 同样长。先写的 IF 赢得平局，但名字仍可能延长。':
          prev==='IF'?'更长的 ID 覆盖了较短的 IF，规则优先级只在同长度时使用。':
          '把最近成功的位置更新到 '+end+'。如果后面仍有字符，再试着延长一次。',statuses,j)
      }
      const word=source.slice(start,end),kind=best.kind
      words.push([kind,end-start])
      start=end
      best=null
      show(start===source.length?'结果　'+words.map(w=>w[0]).join(' · '):'交出 '+kind+'，回到公共入口',
        '把 '+word+' 交给 '+kind+'。'+(start===source.length?'已经读完，共 '+words.length+' 个词。':'下一个字符从偏移 '+start+' 重新参加比较。'))
    }
    return {label:source,steps}
  }
  window.lessonDemo({title:'三条词法规则怎样轮流胜出',intro:'让 IF、ID 和等号在同一段输入上竞争。看 IF 何时赢得平局，又在什么情况下把先前的记录让给 ID。',
    cases:['ifx=if','if=ifx','i==if'].map(lex),custom:{prompt:'输入 1 至 8 个小写英文字母或等号。',initial:'ifif=i',run:lex}})
})()
