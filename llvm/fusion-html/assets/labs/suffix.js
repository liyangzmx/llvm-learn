window.paperLab('suffix',[
  ['输入串',[['aabb','aabb'],['abb','abb'],['abba','abba'],['bb','bb'],['abbabb','abbabb']]]
],({strip,row,cells,quiz,end},word)=>{
  const n=word.length,ok=word.endsWith('abb')
  const board=strip('匹配整个串','(a|b)*abb')+cells([...word].map((c,i)=>[c,i]))
  quiz(board,'星号部分最少能重复几次？',0,[0,1,2,3],
    '星号可以重复零次。','先把末尾三个字母遮住，剩下的部分允许为空。')
  quiz(board,'如果匹配成功，末尾固定部分只能从哪个位置开始？',n<3?'short':n-3,
    [...Array.from(word,(_,i)=>[i,'位置 '+i]),['short','连三格都没有']],
    n<3?'总长度不足三。':'从右边数三格，起点下标为 '+(n-3)+'。','星号只管前面。末尾没有别的符号接住剩余字符。')
  const split=board+row('候选末尾',word.slice(-3))
  quiz(split,'整个串能匹配吗？',ok?'yes':'no',[['yes','能'],['no','不能']],
    '末尾必须逐字等于 abb。','中途见过 abb 也不代表最后三格就是 abb。')
  end(split,ok?'接受，星号重复 '+(n-3)+' 次。':'拒绝整串。',ok?'前面留下 '+(word.slice(0,-3)||'空串')+'，每一格都可由 a 或 b 生成。':'把这个例子带到下一章，检查机器读完最后一格停在哪里。')
})
