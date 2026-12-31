window.paperLab('order',[
  ['访问顺序',[['row','逐行'],['column','逐列向右'],['reverse','逐列向左']]]
],({strip,row,cells,quiz,end},order)=>{
  const mat=[1,2,3,4,0,0,0,10,0,0,0,20]
  const seq={row:[4,5,6,8,9,10],column:[4,8,5,9,6,10],reverse:[6,10,5,9,4,8]}[order]
  const pos=k=>'('+Math.floor(k/4)+','+(k%4)+')'
  const board=now=>strip('写 (i,j)','读 (i−1,j+1) 后加 1')+cells(mat.map((v,i)=>[v,pos(i)]),now,4)
  let stale=0
  for(const to of seq){
    const from=to-3,v=mat[from],early=seq.includes(from)&&seq.indexOf(from)>seq.indexOf(to)
    if(early)stale++
    quiz(board(to)+row('要写入 '+pos(to),'读 '+pos(from)),'这一刻实际会读到哪个数？',v,[0,2,3,4,5,10],
      early?'读到了还未更新的初值。':'此时该格已经就绪。','照现在纸面上的数回答。不要抢先填入未来才会写下的数。')
    mat[to]=v+1
  }
  end(board(-1),'第三行变成 '+mat.slice(8).join('、')+'。',
    '提前读取旧值 '+stale+' 次。每格依赖右上方。固定列时从右向左排，右边一列会先准备好。')
})
