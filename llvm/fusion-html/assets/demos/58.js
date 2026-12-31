(() => {
  'use strict'
  const {step,text,box,cells,arrow}=window.demoArt
  const input=[3,-2,0,5,4,7,-1,6,2,-9]
  const positive=v=>Math.max(v,0)
  const blank=['·','·','·','·']
  function run(label,n,start=0,data=input.slice(0,n)){
    const full=n-n%4,tail=n-full
    const steps=[],acc=[0,0,0,0]
    let pair=null,total=null
    function record(title,note,i=-1,phase=''){
      const chunk=['load','mask','add'].includes(phase)
      let lanes=text(8,16,'数组长度 '+n,17,'teal','start',660)+text(352,16,'整组 '+full/4+'　余项 '+tail,16,'muted','end')
      for(let row=0;row<3;row++){
        const y=46+44*row,j=row*4
        const tone=Array.from({length:4},(_,k)=>j+k>=n?'dim':(chunk&&i===j||phase==='tail'&&j+k===i)?'hot':j+k<i?'ok':'')
        lanes+=text(8,y+17,'从 '+j,16,'muted','start')+cells(64,y,288,34,blank.map((_,k)=>data[j+k]??'×'),tone)
      }
      const mask=chunk&&phase!=='load'?data.slice(i,i+4).map(v=>v>0?'真':'假'):blank
      lanes+=text(8,210,phase==='tail'?'余项':'掩码',16,'ink','start')
      lanes+=phase==='tail'?box(64,192,288,36,'单独处理 a['+i+'] = '+data[i],'hot',17):
        cells(64,192,288,36,mask,mask.map(m=>m==='真'?'ok':'dim'),17)
      lanes+=text(180,244,'× 超出数组，禁止读取',15,'muted')
      const contribution=chunk&&phase!=='load'?data.slice(i,i+4).map(positive):blank
      let tree=text(8,16,'四个位置分别取正',17,'teal','start',660)+text(352,16,'初值 '+start,17,'muted','end')
      tree+=cells(8,40,344,34,contribution,phase==='mask'?['hot','hot','hot','hot']:-1)
      tree+=text(8,100,'四路和',16,'ink','start')+cells(80,82,272,36,acc,phase==='add'?['ok','ok','ok','ok']:-1)
      if(pair){
        for(const x of [112,182,250,320])tree+=arrow(x,120,x,138)
        tree+=cells(80,140,272,34,pair,phase==='pair'?['hot','hot']:['ok','ok'])
        tree+=text(8,157,'合并',16,'ink','start')
      }
      if(total!==null)tree+=box(8,194,344,48,'当前总和　'+total,phase==='done'?'ok':'hot',20)
      else tree+=text(180,218,'总和初值 '+start+' 暂时单独放着',16,'muted')
      steps.push(step(title,note,lanes,tree))
    }
    record('先圈出能整组读入的范围','每次必须能安全读取连续四项。'+n+' 项中有 '+full+' 项可以分为整组，留下 '+tail+' 项单独处理。四路和都从零开始。')
    for(let i=0;i<full;i+=4){
      const group=data.slice(i,i+4),terms=group.map(positive)
      record('读入下标 '+i+' 到 '+(i+3),'四个元素同时进入各自通道。先逐格判断是否严格大于零，再按一次下一步核对。',i,'load')
      record('选出要加的数','掩码为真的格子保留原数，其余改为零。本组实际贡献为 '+terms.join('、')+'，还没有动下面的四路和。',i,'mask')
      terms.forEach((v,k)=>acc[k]+=v)
      record('每个通道只加自己的数','下标除以 4 余数相同的项在同一路。四条部分和变成 '+acc.join('、')+'。',i,'add')
    }
    pair=[acc[0]+acc[1],acc[2]+acc[3]]
    record('把四路合成两路','相邻两路先加，得到 '+pair[0]+' 和 '+pair[1]+'。'+(!full?'这一组输入太短，没有执行向量循环。':'原数组的整组元素各贡献过一次。'),full,'pair')
    total=pair[0]+pair[1]+start
    record('合成一路，初值只加一次',pair.join(' + ')+' + '+start+' = '+total+'。'+(start?'若每个通道都从 '+start+' 开始，会额外多算 '+3*start+'。':tail?'下一步只需查看没有凑成整组的数。':'已凑成整组，没有余项。'),full,'sum')
    for(let i=full;i<n;i++){
      const old=total
      total+=positive(data[i])
      record('逐项收尾，检查下标 '+i,'只读这一个元素。'+old+' + '+positive(data[i])+' = '+total+'，不能为了凑够四项而越过数组末尾。',i,'tail')
    }
    const check=data.reduce((s,x)=>s+positive(x),start)
    if(total!==check)throw Error('positive vector reduction')
    record('与逐项计算核对，结果 '+total,'从初值 '+start+' 起逐个累加正数，得到 '+check+'。向量部分处理 '+full+' 项，末尾再读 '+tail+' 项，恰好覆盖整个数组。',n,'done')
    return {label,steps}
  }
  window.lessonDemo({title:'把四条累加链合回一条',intro:'四个通道同时比较、选择、累加。观察从第几项起要单独处理，再换一个非零初值，看看它应该在哪里加入。',
    cases:[run('十项',10),run('七项',7),run('初值为 5',10,5),run('只有三项',3)],
    custom:{prompt:'输入 1～10 个整数，每项在 −99～99 之间，用空格分开。总和从零开始。',initial:'1 -2 3 -4 5 6',run:s=>{
      const values=s.replaceAll('−','-').split(/\s+/)
      if(values.length>10||!values.every(v=>/^-?\d{1,2}$/.test(v)))throw Error('请用空格隔开 1～10 个整数，绝对值不超过 99。')
      return run('自选数组',values.length,0,values.map(Number))
    }}})
})()
