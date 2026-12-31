(() => {
  'use strict'
  const {step,text,box,arrow,path}=window.demoArt
  const hex=n=>'0x'+n.toString(16).toUpperCase()
  const offset=0x2000,vaddr=0x3000,filesz=0x180,memsz=0x300
  function run(label,base,delta){
    const start=base+vaddr,target=start+delta
    const d=target-start,inside=d>=0&&d<memsz,fromFile=inside&&d<filesz
    const source=fromFile?hex(offset+d):inside?'初值为零':'本段未覆盖'
    const steps=[]
    function record(i,title,note){
      const left=12,span=336,mid=left+span*filesz/memsz,last=left+span
      let map=text(12,18,'文件偏移',17,'teal','start',680)+text(348,18,'PT_LOAD · 数据段',16,'muted','end')
      map+=box(left,52,mid-left,40,'文件给出 0x180',i===0?'hot':'ok',17)
      map+=text(left,112,hex(offset),16,'muted','start')+text(mid,112,hex(offset+filesz),16,'muted')
      if(i>=1){
        map+=path('M12 126V166 M180 126V166','muted',1.5,'4 4')
        map+=box(left,172,mid-left,40,'来自文件',i===5&&fromFile?'hot':'ok',17)
        map+=box(mid,172,last-mid,40,i<2?'待补齐':'初始全零',i===2||i===5&&inside&&!fromFile?'hot':'dim',17)
        for(const [x,addr,anchor] of [[left,start,'start'],[mid,start+filesz,'middle'],[last,start+memsz,'end']])
          map+=text(x,236,hex(addr),16,'ink',anchor)
      }
      if(i>=3){
        const x=left+span*d/memsz
        map+=arrow(x,130,x,170,'accent')
        if(i===5&&fromFile)map+=arrow(x,30,x,50,'accent')
      }
      const facts=[['装载偏移 B',hex(base)],['虚拟段首',hex(start)],['内存长度',hex(memsz)],['待查字节',hex(target)],['段内偏移',hex(d)],['字节来源',source]]
      let outcome=text(180,16,'按字节找初值，右端不包含',17,'teal','middle',650)
      facts.forEach(([what,value],j)=>{
        const y=36+36*j
        outcome+=text(12,y+14,what,16,j===i?'accent':'ink','start')
        outcome+=box(132,y,216,30,j<=i?value:'·',j===i?'hot':j<i?'':'dim',17)
      })
      steps.push(step(title,note,map,outcome))
    }
    record(0,'从程序头读出文件范围','文件从 '+hex(offset)+' 开始提供 '+hex(filesz)+' 个字节，最后一字节是 '+hex(offset+filesz-1)+'。这一段的链接时虚拟地址却从 '+hex(vaddr)+' 开始。')
    record(1,'把虚拟段首移到 '+hex(start),'用装载偏移 '+hex(base)+' 加链接地址 '+hex(vaddr)+'。两条虚线之间，上下两排中离段首同样远的字节互相对应。')
    record(2,'内存里的段还要多长一截','内存长度是 '+hex(memsz)+'。从 '+hex(start+filesz)+' 到 '+hex(start+memsz-1)+' 的字节不占这段的文件内容，初始值都为零。')
    record(3,'定位 '+hex(target),'橙色箭头对准要查的字节。三处刻度分别代表段首、补零起点和段尾之后的第一个地址。')
    record(4,'先减去虚拟段首',hex(target)+' − '+hex(start)+' = '+hex(d)+'。现在只比较段内距离，依次核对内存长度和文件长度。')
    record(5,fromFile?'对应文件偏移 '+source:source,!inside?'偏移已到内存长度，不能再用本段规则推断。还需检查其他映射才能判断能否访问。':fromFile?
      '偏移小于 '+hex(filesz)+'。回到文件，把 '+hex(d)+' 加到文件段首 '+hex(offset)+'，两根箭头在同一列。':
      '偏移仍在内存段里，但已不小于 '+hex(filesz)+'。查下一段文件内容无法得到这个字节，它在装载时补零。')
    return {label,steps}
  }
  window.lessonDemo({title:'把 ELF 文件的一段铺进内存',intro:'上排按文件位置编号，下排按虚拟地址编号。试着从箭头往回找字节，特别留意文件结束后的第一个位置。',
    cases:[run('段内读数',0x400000,0x120),run('补零起点',0x400000,0x180),run('段尾之外',0x400000,0x300),run('整体平移',0x600000,0x120)],
    custom:{prompt:'装载偏移 0x400000。输入虚拟地址 0x403000～0x403300。',initial:'0x40317f',run:s=>{
      if(!/^0x403[0-9a-f]{3}$/i.test(s)||Number(s)>0x403300)throw Error('输入带 0x 的十六进制地址，例如 0x40317f。')
      return run(s,0x400000,Number(s)-0x403000)
    }}})
})()
