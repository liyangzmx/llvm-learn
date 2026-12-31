(() => {
  'use strict'
  const {step,text,box,arrow,cells}=window.demoArt
  const graph={B:['R','C'],R:['X'],C:['S'],S:['X'],X:[]}
  const points={B:[180,24],R:[68,119],C:[292,80],S:[292,157],X:[180,229]}
  const keys=Object.keys(graph)
  function run(from,cut){
    const steps=[],seen=new Set(),toward={}
    let front=[]
    function record(title,note,show=false,masked=true){
      const hidden=masked?cut:null
      const edges=keys.flatMap(u=>graph[u].map(v=>{
        const [x,y]=points[u],[a,b]=points[v]
        const scale=Math.max(Math.abs(x-a)/42,Math.abs(y-b)/20)
        const dx=(x-a)/scale,dy=(y-b)/scale
        return u===hidden||v===hidden?'':arrow(a+dx,b+dy,x-dx,y-dy,toward[u]===v?'accent':'muted')
      })).join('')
      const left=edges+keys.map(u=>{
        const [x,y]=points[u]
        return box(x-42,y-20,84,40,u===hidden?'× '+u:seen.has(u)?'✓ '+u:u,
          u===hidden?'dim':front.includes(u)?'hot':seen.has(u)?'ok':'')
      }).join('')+text(77,55,'倒查 ↑',16,'muted')+text(75,206,'从出口 X',15,'muted')
      const witness=[]
      if(seen.has(from))for(let p=from;p;p=toward[p])witness.push(p)
      const right=text(180,16,'从 '+from+' 出发，能绕开 '+cut+' 结束吗？',17)
        +text(180,51,'原图的两条完整路线',16,'muted')
        +[['B','R','X'],['B','C','S','X']].map((row,r)=>
          cells(25,69+r*46,310,36,row.map(k=>k===hidden?'× '+k:k),row.map(k=>k===hidden?'dim':
            show&&witness.length&&row.join('').endsWith(witness.join(''))&&witness.includes(k)?'ok':k===from?'hot':''))).join('')
        +text(180,178,'倒查到的块　'+([...seen].join('、')||'尚无'),16,'muted')
        +box(12,202,336,40,show?(witness.length?'可走 '+witness.join(' → '):'没有绕行路线'):front.length?'本轮找到 '+front.join('、'):masked?'先遮住 '+cut:'把两处返回都接到 X','hot',17)
      steps.push(step(title,note,left,right))
    }
    record('把箭头全部反转','右边按正向列出两条从 B 到 X 的路线。从 '+from+' 出发，只需检查它所能走的后半段。左边把两处返回都接到虚拟出口 X，再反转箭头。',false,false)
    record('拿掉 '+cut+' 和所有相连的边','左图只画拿掉 '+cut+' 后的反向边。若倒查仍能到 '+from+'，就找到了一条绕路。')
    if(cut!=='X'){
      seen.add('X')
      front=['X']
      record('从虚拟出口 X 起步','在反图中，每走一步就找到一个原来能通向已知出口的块。只沿还在的边走。')
      while(front.length){
        const next=keys.filter(u=>u!==cut&&!seen.has(u)&&graph[u].some(v=>front.includes(v)))
        for(const u of next){
          toward[u]=graph[u].find(v=>front.includes(v))
          seen.add(u)
        }
        front=next
        if(front.length)record('倒查到 '+front.join('、'),'把箭头读回正向。'+front.map(u=>u+' 能走到 '+toward[u]).join('，')+'，因此也能不经 '+cut+' 走到 X。')
      }
    }
    record(cut+(seen.has(from)?' 不后支配 ':' 后支配 ')+from,
      seen.has(from)?'右下方是从指定起点出发的反例。找到一条这样的正常结束路径，就足以否定每条路径都经过 '+cut+'。':
      cut==='X'?'每条正常结束的路径都以虚拟出口为终点。遮掉出口就无处起步。':
      cut===from?'起点本身也算经过。后支配允许自己后支配自己，严格后支配才会排除这一项。':
      '所有能绕开 '+cut+' 走到 X 的块都已经打勾，'+from+' 不在其中。从它出发的每条正常结束路径都必须经过 '+cut+'。',true)
    return {label:'从 '+from+' 遮 '+cut,steps}
  }
  window.lessonDemo({
    title:'遮住一个块，倒查还能到哪里',intro:'在两条返回路径上检验后支配。左侧箭头都已反转，右侧保留原顺序。选一个起点和一块遮板来试。',
    cases:[run('B','S'),run('C','S'),run('B','X')],
    custom:{prompt:'先填起点 B、C、R 或 S，再填遮住的块 B、C、R、S 或 X，中间留空格。',initial:'B R',run:value=>{
      const s=value.trim().toUpperCase()
      if(!/^[BCRS]\s+[BCRSX]$/.test(s))throw Error('请填两个块名，例如 C S。X 只能放在第二位。')
      return run(...s.split(/\s+/))
    }}
  })
})()
