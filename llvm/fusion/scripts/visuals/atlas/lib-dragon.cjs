'use strict'
// Matching pictures share a layout; the input, derivation and decisions belong to the chapter.
module.exports = add => {
  const parts = x => typeof x==='string'?x.split('|'):x
  function pic(ref,section,title,lead,steps,draw){
    const [ch,sec]=String(section).split('.')
    const refs=String(ref).split(',').map(v=>'龙'+v.slice(0,2)+'-'+v.slice(2).padStart(3,'0'))
    add(+ch,sec,title,lead,steps.map(parts),draw,{key:'atlas-d'+String(ref).split(',')[0],refs})
  }
  // A horizontal ribbon can stand for a token stream, a stack or a sequence of slots.
  function tape(g,y,items,hot=-1,x=8,w=384,h=36){
    const values=parts(items),pitch=w/values.length
    values.forEach((v,j)=>g.box(x+pitch*(j+.5),y,pitch-4,h,v,
      typeof hot==='function'?hot(j):hot===j,16))
  }
  function table(g,i,rows,widths,top=28,gap=48){
    rows.forEach((r,j)=>{
      const row=parts(r),y=top+j*gap
      let x=8
      row.forEach((v,k)=>{
        const w=widths[k]
        if(!j)g.text(x+w/2,y,v,15,'muted','middle',540,w-6)
        else if(j<=i+1)g.box(x+w/2,y,w-4,gap-8,v,i+1===j&&k===row.length-1,16)
        else g.line(x+6,y,x+w-6,y,false,true)
        x+=w
      })
    })
  }
  function col(ref,sec,title,lead,head,widths,rows,foot){
    pic(ref,sec,title,lead,rows.map(r=>r.slice(1)),(i,g)=>{
      const gap=Math.min(66,Math.floor(245/rows.length))
      table(g,i,[head,...rows.map(r=>r[0])],widths,22,gap)
      g.text(200,308,typeof foot==='string'?foot:foot[i],16,'teal','middle',600,382)
    })
  }
  function strip(g,i,rows,{x=126,wide=178,y=28,bottom=302}={}){
    const step=(bottom-y)/(rows.length-1)
    for(let j=0;j<=i&&j<rows.length;j++){
      const [s,side]=parts(rows[j]),cy=y+step*j
      if(j)g.arrow(x,cy-step+19,x,cy-19,i===j)
      g.box(x,cy,wide,38,s,i===j)
      if(side)g.text((400+x+wide/2)/2,cy,side,16,'muted','middle',550,382-x-wide/2)
    }
  }
  function flow(ref,sec,title,lead,rows){
    pic(ref,sec,title,lead,rows.map(r=>r.slice(1)),(i,g)=>strip(g,i,rows.map(r=>r[0]),{x:113,wide:204,y:42,bottom:294}))
  }
  // Nested [label, ...children] syntax. Leaf widths bound subtree extents.
  function tree(g,ast,focus=[],top=26,bottom=256){
    function plan(t){
      const [label,...kids]=Array.isArray(t)?t:[t],children=kids.map(plan)
      return {label,children,width:children.reduce((a,b)=>a+b.width,0)||1,depth:Math.max(0,...children.map(x=>x.depth+1))}
    }
    const root=plan(ast),gap=(bottom-top)/Math.max(1,root.depth)
    function visit(node,left,width,y){
      const {label,children}=node,cx=left+width/2,hit=focus.includes(label)
      let x=left
      const w=Math.min(width-6,Math.max(48,18*label.length+10))
      for(const [j,c] of children.entries()){
        const cw=width*c.width/node.width,child=x+cw/2
        const start=cx+(j-(children.length-1)/2)*Math.min(18,(w-8)/children.length)
        const from=y+16,to=y+gap-16,h=from+(to-from)*(.4+Math.abs(j-(children.length-1)/2)*.12)
        const r=Math.min(7,Math.abs(start-child)/2),s=Math.sign(child-start)*r
        g.path(r?'M'+start+' '+from+'V'+(h-r)+'q0 '+r+' '+s+' '+r+'H'+(child-s)+'q'+s+' 0 '+s+' '+r+'V'+to:'M'+start+' '+from+'V'+to,focus.includes(c.label))
        visit(c,x,cw,y+gap)
        x+=cw
      }
      g.box(cx,y,w,32,label,hit)
    }
    visit(root,4,392,top)
  }
  function grow(ref,sec,title,lead,rows){
    pic(ref,sec,title,lead,rows.map(r=>r.slice(2)),(i,g)=>{
      const [ast,focus,,result]=rows[i]
      tree(g,ast,parts(focus))
      g.text(200,309,result,18,'teal','middle',600,380)
    })
  }
  function fork(g,i,labels,legend=['真','假'],join=true){
    const [a,b,c,d]=parts(labels),xs=[100,300]
    for(let j=0;j<2;j++){
      const x=xs[j],s=j?1:-1
      if(i<j)continue
      g.path('M'+(200+s*32)+' 68V88q0 8 '+(s*8)+' 8H'+(x-s*8)+'q'+(s*8)+' 0 '+(s*8)+' 8V148',i===j)
      g.text(x-s*33,125,legend[j],15)
      if(join&&i>=2){
        g.path('M'+x+' 196V232q0 8 '+(-s*8)+' 8H'+(200+s*38)+'q'+(-s*8)+' 0 '+(-s*8)+' 8V270',i===2)
      }
      g.box(x,172,174,48,j?c:b,i===j)
    }
    g.box(200,44,220,48,a)
    if(i>=2)g.box(200,294,join?220:348,48,d,true)
  }
  return {pic,tape,table,col,strip,flow,tree,grow,fork}
}
