(() => {
  'use strict'
  const {step,text,box,cells,arrow}=window.demoArt
  // Accept exactly POINT EXP? or D+ EXP, where POINT requires a digit on at least one side.
  const transitions=[
    {D:1,'.':2},{D:1,'.':3,E:4},{D:3},{D:3,E:4},{D:6,sign:5},{D:6},{D:6}
  ]
  const labels=['起点','整数段','孤立的点','小数部分','指数标记','指数符号','指数数字','无路可走']
  const hints=['先找数字或小数点','还要小数点或指数','点后至少要有一位数字','可以结束，也可补指数','可带正负号，必须有数字','符号后必须有数字','可结束，还能接数字','不能再延长为合法浮点数']
  function test(source){
    if(!/^[0-9.eE+-]{1,10}$/.test(source))throw Error('请用数字、小数点、e、E、+、- 写 1 至 10 个字符。')
    const input=[...source],steps=[]
    let state=0
    function draw(i,prev,c,title,note,end=false){
      const accept=state===3||state===6
      const flags=input.map((_,j)=>j===i-1&&!end?'hot':j<i?'ok':'dim')
      const left=text(180,21,'逐字符判定整个输入',18,'teal')+cells(4,46,352,42,input,flags,17)+
        box(6,124,118,40,labels[prev],'',16)+arrow(124,144,236,144,'accent')+
        text(180,121,end?'结束':c||'准备',16)+box(236,124,118,40,labels[state],'hot',16)+
        text(180,213,hints[state],17,'teal')
      const right=text(180,17,'当前前缀属于哪一段',17,'teal')+
        ['D+','POINT','e 或 E','可选正负号','D+'].map((s,j)=>{
          const match=[1,3,4,5,6][j]===state||state===2&&j===1
          return box(10,46+31*j,137,28,s,match?'hot':'',16)+
            text(163,60+j*31,['整数起步','小数起步','打开指数段','只许一个','补足指数数字'][j],15,'ink','start')
        }).join('')+box(6,211,348,40,(end?'整串':'若现在结束')+(accept?'符合 FLOAT':'不符合 FLOAT'),accept?'ok':'hot',17)
      steps.push(step(title,note,left,right))
    }
    draw(0,0,'','先辨认两种起点','左边可以从整数段或小数部分起步。只有整数段时，必须再有一段完整指数才符合 FLOAT。这里 D 表示一位十进制数字。')
    let i=0
    for(const c of input){
      const key=/\d/.test(c)?'D':/[eE]/.test(c)?'E':c==='.'?'.':'sign'
      const prev=state
      state=transitions[prev][key]??7
      draw(++i,prev,c,'读 '+c+'，'+labels[state],state===7?labels[prev]+' 后面不能接 '+c+'，后面再加字符也无法补救。':hints[state]+'。此时已读前缀为 '+source.slice(0,i)+'。')
      if(state===7)break
    }
    const ok=state===3||state===6
    draw(i,state,'',(ok?'接受 ':'拒绝 ')+source,ok?'已完整读完，而且满足小数或带指数数字的条件。':'失败原因是'+hints[state]+'。这里判定整串，扫描器仍可能把较短的前缀交给别的规则。',true)
    return {label:source,steps}
  }
  window.lessonDemo({title:'浮点写法在哪一步才算完整',intro:'从 .5e-2 删除最后一位，再比较 2. 与单独的小数点。右下角一直回答“停在这里算不算一个浮点数”。',
    cases:['.5e-2','.5e-','2.','3E4','.'].map(test),custom:{prompt:'用数字、小数点、e、E、+、- 写 1 至 10 个字符。仅按本节的 FLOAT 规则检查。',initial:'1.e+3',run:test}})
})()
