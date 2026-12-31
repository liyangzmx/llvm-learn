// FIRST of a sequence must scan past every nullable prefix. Snapshot rounds avoid dependence on rule order.
(() => {
  const samples=[
    ['书中表达式',['E TR','R -TR','R','T FU','U *FU','U','F (E)','F v']],
    ['连续可空',['S ABc','A a','A','B b','B']],
    ['表格冲突',['S Aa','A a','A']]
  ]
  function analyze([label,source]){
    const rules=source.map(row=>row.split(' ')).map(([lhs,rhs=''],i)=>({lhs,rhs,no:i+1,label:lhs+' → '+(rhs||'ε')}))
    const names=[...new Set(rules.map(r=>r.lhs))]
    const terms=[...new Set(rules.flatMap(r=>[...r.rhs]).filter(c=>!names.includes(c))),'$']
    const empty=()=>Object.fromEntries(names.map(n=>[n,new Set()]))
    function firstOf(s,first){
      const out=new Set()
      for(const symbol of s){
        const f=first[symbol]||new Set([symbol])
        for(const t of f)if(t!=='ε')out.add(t)
        if(!f.has('ε'))return out
      }
      return out.add('ε')
    }
    const history=[]
    function fix(kind,update){
      let now=empty()
      if(kind==='FOLLOW')now[names[0]].add('$')
      let changes
      do{
        const next=Object.fromEntries(names.map(n=>[n,new Set(now[n])]))
        changes=[]
        function add(n,values,rule,why){
          const added=[...values].filter(v=>!next[n].has(v))
          if(!added.length)return
          for(const v of added)next[n].add(v)
          changes.push({n,added,rule,why})
        }
        for(const rule of rules)update(rule,now,add)
        history.push({kind,changes,next})
        now=next
      }while(changes.length)
      return now
    }
    const first=fix('FIRST',(r,f,add)=>add(r.lhs,firstOf(r.rhs,f),r,'查看右部，越过可空的前缀。'))
    const follow=fix('FOLLOW',(r,f,add)=>{
      for(let i=0;i<r.rhs.length;i++){
        const n=r.rhs[i]
        if(!f[n])continue
        const rest=r.rhs.slice(i+1),suffix=firstOf(rest,first)
        const nullable=suffix.delete('ε')
        add(n,suffix,r,'后缀 '+rest+' 的开头可以紧跟在 '+n+' 后面。')
        if(nullable)add(n,f[r.lhs],r,'后面没有必读的字符，所以从 '+r.lhs+' 继承后继。')
      }
    })
    return {label,rules,names,terms,first,follow,history,firstOf:s=>firstOf(s,first)}
  }
  window.predict=samples.map(analyze)
})()
