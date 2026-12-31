'use strict'
// The source index is stored with the lesson so the two editions can share evidence.
const lesson = add => (id,section,title,lead,steps,draw)=>{
  const [ch,s]=section.split('.').map(Number)
  const key='atlas-c'+id,refs=['码'+id.slice(0,2)+'-0'+id.slice(2)]
  add(ch,s,title,lead,steps,draw,{key,refs})
}
const cap=(g,label,y=318)=>g.text(200,y,label,16,'teal','middle',600,380)
const head=(g,label)=>g.text(200,20,label,17,'muted','middle',570,378)
// A row of adjacent fields, indexed by column. Empty cells mark unassigned positions.
function cells(g,y,values,active=-1,x=8,w=384,h=40,size=17){
  const col=w/values.length
  values.forEach((s,k)=>g.box(x+(k+.5)*col,y,col-4,h,s,Array.isArray(active)?active.includes(k):active===k,size))
}
// Consecutive stages of a transformation, with a parallel lane for state or cost.
function stages(g,i,rows,header,last,focus=i){
  head(g,header)
  const dy=Math.min(74,244/rows.length),top=170-(rows.length-1)*dy/2
  rows.forEach(([op,state],k)=>{
    const y=top+dy*k
    if(k>0)g.arrow(110,y-dy+18,110,y-18,k===focus,k>focus)
    g.box(110,y,196,36,op,k===focus,16)
    if(k<=focus)g.text(304,y,state,16,k===focus?'accent':'ink','middle',560,170)
  })
  cap(g,last)
}
// Independent orthogonal routes from above or below the centre.
function pair(g,y,down,active=-1,dashed=false){
  for(let j=0;j<2;j++){
    const x=92+216*j,m=174+52*j,sign=j?-1:1
    const a=down?m:x,b=down?x:m,r=down?-sign:sign
    const d='M'+a+' '+y+'v10q0 8 '+(8*r)+' 8 H'+(b-8*r)+'q'+(8*r)+' 0 '+(8*r)+' 8v10'
    g.path(d,j===active,dashed)
  }
}
function diamond(g,i,labels,focus=[0,1,2,3][i],base=42){
  const [t,l,r,b]=labels
  pair(g,base+24,true,focus===1?0:focus===2?1:-1)
  pair(g,base+116,false,focus===1?0:focus===2?1:-1)
  g.box(200,base,198,48,t,focus===0)
  g.box(92,base+88,168,56,l,focus===1)
  g.box(308,base+88,168,56,r,focus===2)
  g.box(200,base+176,216,48,b,focus===3)
}
function row(g,y,names,highlight=-1){
  const pitch=392/names.length,w=pitch-28
  names.forEach((s,j)=>{
    const x=4+pitch*(j+.5)
    if(j)g.arrow(x-pitch+w/2,y,x-w/2,y,j===highlight)
    g.box(x,y,w,52,s,j===highlight,16)
  })
}
module.exports={lesson,head,cap,cells,stages,pair,diamond,row}
