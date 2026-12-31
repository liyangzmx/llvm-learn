'use strict'
// Plots use the same 400 × 340 coordinate system on paper and on a phone.
function register(add){
  return (id,ch,section,title,lead,steps,draw)=>{
    const refs=id.split(' ').map(k=>'码'+k.slice(0,2)+'-0'+k.slice(2))
    add(ch,section,title,lead,steps,draw,{refs,key:'atlas-m'+id.slice(0,4)})
  }
}
// Centres are explicit. A track is a sequence of physically adjacent slots.
function track(g,y,label,slots,hot=[],w=316){
  const pitch=w/slots.length
  g.text(6,y,label,16,'ink','start')
  slots.forEach((s,j)=>g.box(392-w+(j+.5)*pitch,y,pitch-5,38,s,hot.includes(j),16))
}
function rows(data){
  return (i,g)=>{
    const pitch=Math.min(79,324/data.length)
    data.forEach(([name,v,hot],j)=>{
      if(j>i)return
      track(g,170+(j-(data.length-1)/2)*pitch,name,v.split('|'),j===i?hot:[])
    })
  }
}
function history(states,caption){
  return (i,g)=>{
    const h=Math.min(66,282/states.length)
    states.forEach(([label,data,pick],j)=>{
      if(j>i)return
      track(g,44+h*j,label,data.split('|'),j===i?pick:[])
    })
    g.text(200,311,caption[i],16,'teal')
  }
}
// A programme order is a vertical chain. Use a second column for the corresponding fact.
function stages(links){
  return (i,g)=>{
    let h=330/links.length
    links.forEach(([action,detail],j)=>{
      const y=170+(j-(links.length-1)/2)*h
      if(j)g.arrow(98,y-h+21,98,y-21,i===j)
      g.box(98,y,184,42,action,i===j)
      if(i>=j){g.line(191,y,211,y,i===j,true);g.text(218,y,detail,16,i===j?'accent':'ink','start',540,175)}
    })
  }
}
function fork(g,x,y,w,drop,[a,b,c],pick=-1){
  const path=(s,d)=>'M'+(x+s*14)+' '+(y+18)+'v'+(drop/2-26)+'q0 8 '+s*8+' 8h'+s*(w-30)+'q'+s*8+' 0 '+s*8+' 8V'+(y+drop-18)
  g.path(path(-1),pick===1)
  g.path(path(1),pick===2,true)
  for(const [j,n] of [a,b,c].entries())g.box(x+[0,-w,w][j],y+(j?drop:0),w*1.55,36,n,pick===j)
}
function join(g,x,y,w,drop,name,active){
  for(const s of [-1,1])g.path('M'+(x+s*w)+' '+(y+18)+'v'+(drop/2-26)+'q0 8 '+(-s*8)+' 8h'+(-s*(w-30))+'q'+(-s*8)+' 0 '+(-s*8)+' 8V'+(y+drop-18),active,s===1)
  g.box(x,y+drop,w*1.6,36,name,active)
}
module.exports={register,track,rows,history,stages,fork,join}
