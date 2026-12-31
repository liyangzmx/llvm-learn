(() => {
  'use strict'
  const {step,text,cells,box,path}=window.demoArt
  const show=s=>s||'ε'
  function split(source){
    if(!/^[()]{1,10}$/.test(source))throw Error('请输入 1 至 10 个英文圆括号，可以故意不配对。')
    const input=[...source],steps=[],levels=[0]
    let cut=-1,issue=''
    function draw(i,title,note,done=false){
      const max=Math.max(4,...levels),pitch=306/input.length
      const x=k=>32+k*pitch,y=h=>176-h*(127/max)
      const left=text(180,16,'未配对左括号数',17,'teal')+
        path('M22 176H350','muted',1.5,'5 4')+
        path(levels.map((h,k)=>(k?'L':'M')+x(k)+' '+y(h)).join(' '),'muted',2)+
        levels.map((h,k)=>box(x(k)-12,y(h)-12,24,24,h,k===cut?'hot':h<0?'dim':'ok',14)).join('')+
        input.map((c,k)=>text(x(k+.5),237,c,18,k===i-1?'accent':'muted')).join('')
      const found=cut>0
      const flags=input.map((_,k)=>k>=i?'dim':found&&(k===0||k===cut-1)?'hot':k===i-1?'hot':'ok')
      const right=text(180,18,'文法　S → ( S ) S　或 ε',18,'teal')+cells(6,46,348,38,input,flags)+
        text(180,116,found?'首次回零在第 '+cut+' 个字符后':'还没有找到第一对括号',16,'muted')+
        box(18,141,324,40,found?'内部　'+show(source.slice(1,cut-1)):'内部　？',found?'ok':'dim',17)+
        box(18,194,324,40,found?'右侧　'+show(source.slice(cut,i))+(done?'':'　…'):'右侧　？',found&&done?'ok':'dim',17)
      steps.push(step(title,note,left,right))
    }
    draw(0,'从高度 0 开始','每遇到左括号就加一，遇到右括号就减一。找到第一次回到 0 的地方，才能把最外层规则中的两个 S 区分开。')
    let i=0
    for(const c of input){
      const height=levels.at(-1)+(c==='('?1:-1)
      levels.push(height)
      i++
      if(height<0){
        issue='第 '+i+' 个字符没有左括号可配'
        draw(i,'高度第一次变成负数',issue+'，再读多少左括号也不能改变前面这段前缀。')
        break
      }
      const first=height===0&&cut<0
      if(first)cut=i
      draw(i,first?'第一次回到 0，记下切口':'读 '+c+'，高度为 '+height,
        first?'第 1 个左括号和第 '+i+' 个字符配对。它们中间是第一个 S，其余部分还要继续检查。':
        height===0?'又回到 0。第一对已经闭合，后来读到的括号属于右侧的 S。':
        c==='('?'又有一个左括号尚未匹配。':'刚匹配了离当前位置最近的一个未闭合左括号。')
    }
    if(!issue&&levels.at(-1)>0)issue='读完还缺 '+levels.at(-1)+' 个右括号'
    draw(i,issue?'不匹配，'+issue:'匹配，第一对在 1 和 '+cut,
      issue?'合法串的所有前缀高度都要非负，整串高度还必须回到 0。'+(cut>0?'只检查第一对会漏掉右侧的问题。':''):
      '内部是 '+show(source.slice(1,cut-1))+'，右侧是 '+show(source.slice(cut))+'。ε 代表空串。两段都能再按同一规则分解。',true)
    return {label:source,steps}
  }
  window.lessonDemo({title:'第一个左括号必须和谁配对',intro:'一步一步改变高度，看清“第一次回到 0”和“最后一次回到 0”的不同。试试左右括号一样多却没有配好的串。',
    cases:['(())()','()()','())(','(()'].map(split),custom:{prompt:'输入 1 至 10 个英文圆括号。',initial:'(()())()',run:split}})
})()
