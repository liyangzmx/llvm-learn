(() => {
  'use strict'
  const {box,cells,text,step}=window.demoArt
  function run(input){
    const m=/^([A-D]{2,9})\s+([0-8])\s+([0-8])$/.exec(input.toUpperCase())
    if(!m||+m[2]>=+m[3]||+m[3]>=m[1].length)throw Error('请输入 2 到 9 个 A～D 的字母和两个递增的有效下标，从 0 算起。例如 ABABA 0 2。')
    const s=m[1],a=+m[2],b=+m[3],gap=b-a,steps=[]
    function show(title,note,n,scan=false,done=false){
      const row=(start,y)=>{
        const colors=Array.from(s,(_,j)=>j<start?'dim':scan&&j===start+n?'hot':j<start+n?'ok':'')
        return cells(9,y,342,43,[...s],colors,16)
      }
      const left=text(180,20,'下标从 0 开始')+
        cells(9,49,342,39,[...s].map((_,j)=>j),-1,16)+row(a,112)+row(b,175)
      const overlap=Math.max(0,n-gap)
      const right=text(180,20,'两个片段都在同一条指令流里',17)+
        box(24,45,312,44,'已匹配 '+n+' 条',scan?'':'hot')+
        box(24,106,312,44,'起点间隔 '+gap+'，重叠 '+overlap+' 条',overlap?'hot':'')+
        box(24,171,312,44,n?s.slice(a,a+n):'尚无公共部分',done?'hot':'')
      steps.push(step(title,note,left,right))
    }
    let n=0
    while(b+n<s.length){
      const match=s[a+n]===s[b+n]
      show('比较下标 '+(a+n)+' 和 '+(b+n),match?'两处都是 '+s[a+n]+'，下一步把这条也计入共同前缀。':'一个是 '+s[a+n]+'，另一个是 '+s[b+n]+'。不能跳过它们再续接后面的匹配。',n,true)
      if(!match)break
      n++
    }
    show('共同前缀长 '+n,(b+n===s.length?'后一个片段已经到头。':'已经遇到不同指令。')+(n>gap?'第一个片段盖到了第二个的起点，同一位置不能替换两次。':'这两个范围没有共用的位置。'),n)
    const usable=Math.min(n,gap)
    show('不重叠的共同前缀长 '+usable,'固定这两个起点，长度不能超过共同前缀，也不能超过起点之差。'+(usable?'保留 '+s.slice(a,a+usable)+'。是否值得抽成函数还要考虑调用开销、寄存器和副作用。':'没有可以一起取出的指令。'),usable,false,true)
    return {label:s+' '+a+'、'+b,steps}
  }
  window.lessonDemo({title:'同一条指令能替换两次吗？',intro:'把每个字母当成一种可比较的指令。指定两个起点，逐个比较后缀，再检查两份相同的片段有没有占到同一个位置。',
    cases:['ABABA 0 2','ABCABC 0 3','ABBA 0 1'].map(run),custom:{prompt:'输入 2～9 个 A 到 D 的字母，再写两个递增的下标，从 0 算起。三项用空格分开。',initial:'AAAAA 0 1',run}})
})()
