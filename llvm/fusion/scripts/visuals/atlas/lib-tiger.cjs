'use strict'
// Margins are shared between the 400-unit phone canvas and the print panel.
function sheets(add){
  return (id,ch,sec,title,lead,steps,draw)=>{
    const refs=id.split(' ').map(k=>'虎'+k.slice(0,2)+'-0'+k.slice(2))
    const lesson=steps.map(s=>s.split('|'))
    add(ch,sec,title,lead,lesson,(i,g)=>{
      function label(y,s,c='ink',size=16){g.text(200,y,s,size,c,'middle',600,384)}
      function row(y,a,hot=-1,h=36,w=384,x=8,size=16){
        const dx=w/a.length
        a.forEach((v,j)=>{
          if(v!==null)g.box(x+dx*(j+.5),y,dx-4,h,String(v),Array.isArray(hot)?hot.includes(j):j===hot,size)
        })
      }
      function chain(y,a,hot=-1,h=38,w=392,x=4,size=16){
        const dx=w/a.length
        a.forEach((v,j)=>{
          if(j)g.arrow(x+dx*j-12,y,x+dx*j+12,y,j===hot)
          g.box(x+dx*(j+.5),y,dx-24,h,v,j===hot,size)
        })
      }
      function foot(s){g.line(12,284,388,284,false,true);label(311,s,'teal',17)}
      draw(i,g,{label,row,chain,foot})
    },{key:'atlas-t'+id.slice(0,4),refs})
  }
}
module.exports=sheets
