(() => {
  'use strict'
  const {box,cells,text,path,arrow,step}=window.demoArt
  function run(input){
    if(!/^\d{1,2}\s+\d{1,2}$/.test(input))throw Error('输入外层和内层的继续权重，均为 0～99。')
    const [a,b]=input.split(/\s+/).map(Number), outer=8*a, cmp=outer*b, swap=cmp/2
    const steps=[]
    for(let i=0;i<5;i++){
      const node=(y,s,k)=>box(68,y,224,40,s,k===i?'hot':'',17)
      const left=text(180,17,'入口频率 8')+arrow(180,33,180,51)+
        node(53,i?'外层测试 '+(8+outer):'外层测试 ？',1)+
        arrow(180,94,180,126)+node(128,i>=2?'内层测试 '+(outer+cmp):'内层测试 ？',2)+
        arrow(180,169,180,201)+node(203,i>=3?'比较 '+cmp:'比较 ？',3)+
        path('M68 223H34V148H48','muted',2,'5 3')+arrow(48,148,66,148)+
        path('M292 148H327V73H312','muted',2,'5 3')+arrow(312,73,294,73)
      const row=(y,k,s)=>i>=k?box(13,y,334,39,s,i===k?'hot':'',16):''
      const right=text(180,17,'继续与退出的权重')+
        cells(13,42,334,39,['外层 '+a+' 比 1','内层 '+b+' 比 1'],i-1,16)+
        row(92,1,'进入内层  8 × '+a+' = '+outer)+
        row(143,2,'比较  '+outer+' × '+b+' = '+cmp)+
        row(194,3,'交换  '+cmp+' ÷ 2 = '+swap)
      const [title,note]=[
        ['先给出口填数','每次从外面进来，最终都退出一次。把八次退出当作一份，虚线表示走完内层后回到外层，或比较后回到内层。'],
        ['把外层回边接上','入口 8 加上回边 '+outer+'，得到 '+(outer+8)+' 次外层测试。最后一次测试失败也算一次。'],
        ['给内层重新定一份','每次外层成功才进入内层。因此要拿 '+outer+' 乘以 '+b+'。内层测试还要把每次的退出加回来。'],
        ['分开交换和跳过','假设比较后两条边各占一半，交换块估计走 '+swap+' 次。汇合处两条边都要走到。'],
        ['交换 '+swap+'，汇合 '+cmp,'若只比较从栈读回一次的成本，汇合处的候选要付 '+cmp+' 次，交换处付 '+swap+' 次。这是权重估计，已经有序的数组可能一次也不交换。']
      ][i]
      steps.push(step(title,note,left,right))
    }
    return {label:'外 '+a+' 内 '+b,steps}
  }
  window.lessonDemo({title:'改一个回边，哪个值更值得留？',intro:'入口固定为 8，分开调整两重循环继续和退出的比例。先估算测试次数，再给两处读回寄存器的动作计费。',
    cases:['31 31','3 2','4 0'].map(run),custom:{prompt:'外层、内层各给一个 0 到 99 的继续权重，空格分隔。退出权重各为 1。',initial:'2 5',run}})
})()
