(() => {
  'use strict';
  const raw = {
    points: {a:[69,69], b:[265,69], c:[167,159], t:[69,249], x:[265,249]},
    edges: ['ab', 'ac', 'bc', 'ct', 'cx'], move: 'tx'
  };
  const merged = {
    points: {a:[69,69], b:[265,69], c:[167,159], q:[167,249]},
    edges: ['ab', 'ac', 'bc', 'cq']
  };
  const square = {
    points: {p:[78,80], q:[256,80], r:[256,239], s:[78,239]},
    edges: ['pq', 'qr', 'rs', 'sp']
  };
  const post = {
    points: {a:[69,69], b:[265,69], '1':[167,159], q:[69,249], '2':[265,249]},
    edges: ['ab', 'q2']
  };
  const name = v => ({'1':'c₁', '2':'c₂'}[v] || v);
  const palette = ['teal', 'accent', 'ink'];

  function text(x, y, value, size = 17, color = 'ink', bold = false, anchor = 'middle') {
    return `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}"
      style="fill:var(--${color});font-weight:${bold ? 700 : 500}">${value}</text>`;
  }
  function rect(x, y, w, h, bg = 'paper', line = 'rule', radius = 9, stroke = 1.5) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}"
      fill="var(--${bg})" stroke="var(--${line})" stroke-width="${stroke}"/>`;
  }

  function graph({points:original, edges, move}, stack, colors, focus, spill, live, portrait) {
    // Use one position map for vertices, halos, and the corresponding conflict edges.
    const points = portrait
      ? Object.fromEntries(Object.entries(original).map(([v, [x,y]]) => [v, [x + 33, 41 + (y - 69) * 0.85]]))
      : original;
    let g = '';
    for (const pair of (move ? [...edges, move] : edges)) {
      const [v, w] = pair, [x, y] = points[v], [u, z] = points[w];
      const deleted = stack.includes(v) || stack.includes(w);
      const hot = focus && !deleted && pair.includes(focus);
      const stroke = deleted ? 'rule' : hot ? 'accent' : 'muted';
      g += `<path d="M${x} ${y} L${u} ${z}" fill="none" stroke="var(--${stroke})"
        stroke-dasharray="${deleted ? '2 5' : move === pair ? '7 6' : 'none'}"
        stroke-width="${hot ? 3.4 : 2}"/>`;
    }
    for (const [v, [x, y]] of Object.entries(points)) {
      const removed = stack.includes(v), reg = colors[v], highlight = focus === v;
      const assigned = reg != null, color = assigned ? palette[reg] : highlight ? 'accent' : removed ? 'muted' : 'ink';
      const label = spill === v ? '溢出' : assigned ? 'R' + reg : removed ? '栈' : '·';
      if (highlight || live?.includes(v)) {
        g += `<circle cx="${x}" cy="${y}" r="${portrait ? 35 : 40}" stroke="var(--accent)" fill="none" stroke-width="2"/>`;
      }
      g += `<circle cx="${x}" cy="${y}" r="${portrait ? 29 : 33}" fill="var(--${highlight ? 'tint' : removed ? 'panel' : 'paper'})"
        stroke="var(--${color})" stroke-width="${assigned ? 3 : 1.8}" stroke-dasharray="${removed ? '4 4' : 'none'}"/>`;
      g += text(x, y - 2, name(v), 21, color, true) + text(x, y + (portrait ? 18 : 21), label, 16, color, assigned || spill === v);
    }
    return g;
  }

  function painter(K, initial) {
    let model = initial, stack = [], colors = {};
    const steps = [], registers = Array.from({length: K}, (_, i) => i);
    const neighbors = v => model.edges.filter(edge => edge.includes(v)).map(edge => edge.replace(v, ''));
    const available = v => registers.filter(r => !neighbors(v).some(w => colors[w] === r));
    function frame(title, note, focus, action, detail, spill = null) {
      const visible = Object.keys(model.points).filter(v => !stack.includes(v));
      const colored = Object.keys(colors).map(v => `${v} 用 R${colors[v]}`).join('，');
      function draw(portrait) {
        let svg = `<svg viewBox="0 0 ${portrait ? '400 488' : '680 322'}" role="img" aria-label="${title}。${action}。${detail}。栈底到栈顶为 ${stack.join('、') || '空'}。${colored}">`;
        svg += graph(model, stack, colors, focus, spill, null, portrait)
          + text(portrait ? 200 : 167, portrait ? 252 : 311, model.move ? '实线冲突 · 虚线偏好 · 点线暂移' : '实线冲突 · 点线暂移', 16, 'muted')
          + (portrait ? '<g transform="translate(-305 250)">' : '')
          + rect(338, 13, 334, portrait ? 76 : 126, 'panel')
          + text(358, portrait ? 36 : 43, '简化栈 · 栈底 → 栈顶', 17, 'ink', true, 'start')
          + text(650, portrait ? 36 : 43, 'K = ' + K, 17, 'ink', true, 'end');
        for (let i = 0; i < 5; i++) {
          const x = 358 + i * 60;
          const top = i === stack.length - 1;
          svg += rect(x, portrait ? 46 : 61, 52, portrait ? 34 : 55, top ? 'tint' : 'paper', top ? 'accent' : 'rule', 7)
            + text(x + 26, portrait ? 70 : 96, stack[i] || '·', 20, top ? 'accent' : stack[i] ? 'ink' : 'muted', true);
        }
        if (portrait) svg += '</g><g transform="translate(-305 184)">';
        svg += text(505, 175, action, 20, 'ink', true)
          + text(505, 204, detail, 17, 'muted')
          + rect(338, 224, 334, 81, 'panel');
        const popping = Boolean(focus && !stack.includes(focus));
        if (popping) {
          registers.forEach(r => {
            const x = 338 + (r + 0.5) * 334 / K;
            const blockers = neighbors(focus).filter(w => colors[w] === r);
            svg += text(x, 253, 'R' + r, 18, palette[r], true)
              + text(x, 282, blockers.length ? blockers.join('、') + ' 占用' : colors[focus] === r ? '已选' : '可选',
                16, blockers.length ? 'muted' : palette[r], true);
          });
        } else {
          svg += text(505, 254, '余图节点 · ' + visible.length, 17, 'muted')
            + text(505, 284, visible.length ? visible.map(v => v + '(' +
              neighbors(v).filter(w => visible.includes(w)).length + ')').join('  ') : '图已空，准备逆序恢复', 18, 'ink', true);
        }
        return svg + (portrait ? '</g>' : '') + '</svg>';
      }
      steps.push({title, note, html: draw(false), portrait: draw(true)});
    }
    function begin() {
      frame('检查初始冲突', model === square
        ? '四个点都有两条冲突边。没有度小于 2 的点，试着暂时拿走 p，看看恢复时是否有颜色。'
        : 'a、b、c 两两冲突。t 和 x 之间只是一条复制偏好，计算度数时忽略它。',
        '', '先数每个点的邻居', '下方括号里是当前的度');
    }
    function merge() {
      model = merged;
      frame('把 t 和 x 合并为 q', 't 和 x 都只与 c 冲突。合并后 q 仍然只有一个邻居，可以先移走。',
        '', '消除一次复制', 'q 的邻居只有 c');
    }
    function push(v) {
      const adjacent = neighbors(v).filter(w => !stack.includes(w));
      const d = adjacent.length, safe = d < K;
      stack.push(v);
      const action = `度 ${d} ${safe ? '＜' : '≥'} ${K}`;
      frame(`${safe ? '简化' : '暂选溢出候选'} · ${v} 入栈`,
        safe ? `恢复 ${v} 时，至多 ${d} 种颜色被邻居排除。压栈后暂时移走它的冲突边，再数余图各点的度。`
          : `低度规则已用尽。先移走 ${v}，等弹出它时再检查邻居实际占了几种颜色。`,
        v, action, '移走前的邻居为 ' + (adjacent.join('、') || '空集'));
    }
    function pop(preferred = 0) {
      const v = stack.pop(), options = available(v);
      const adjacent = neighbors(v).filter(w => colors[w] != null);
      const detail = '已上色的邻居为 ' + (adjacent.join('、') || '空集');
      if (!options.length) {
        frame(`弹出 ${v} · 没有可用颜色`, 'a 和 b 已占两种颜色，它们又彼此冲突。三角形确实无法用两色完成，接下来把 c 的等待期交给栈槽。',
          v, '两个寄存器都被排除', detail, v);
        return false;
      }
      const chosen = options.includes(preferred) ? preferred : options[0];
      colors[v] = chosen;
      let note = adjacent.length
        ? '只排除相邻点已经用掉的颜色。没有冲突的点即使同时出现在图上，也可以分到同一寄存器。'
        : '第一个弹出的点还没有已上色的邻居。按本例的选择给它 R' + chosen + '。';
      if (!stack.length) note = model === square
        ? 'q 和 s 都只占 R0，p 仍可用 R1。度为 2 并不表示排除了两种颜色，这次候选无需溢出。'
        : '三个寄存器足够。t 和 x 碰巧同用 R1，因此即便一开始没有合并，也能省去复制。';
      frame(`弹出 ${v} · 选 R${chosen}`, note, v, '可选 ' + options.map(r => 'R' + r).join('、'), detail);
      return true;
    }
    return {begin, merge, push, pop, steps};
  }

  // Only two values overlap at once in the rewritten program.
  function rewrite(steps) {
    const allocation = {'1':0, a:0, b:1, q:0, '2':1};
    const i = 5, j = 7, k = 12;
    let r0 = null, r1 = null, slot = null, stores = 0, loads = 0;
    function emit(op, note, active = []) {
      const values = [r0, r1, slot].map(v => v == null ? '—' : v);
      function draw(portrait) {
        let g = `<svg viewBox="0 0 ${portrait ? '400 488' : '680 322'}" role="img" aria-label="${op}。R0、R1、栈槽的有效内容依次是 ${values.join('、')}。">`;
        g += graph(post, [], allocation, '', null, active, portrait)
          + text(portrait ? 200 : 167, portrait ? 252 : 311, '外圈标出仍活跃的寄存器值', 16, 'muted')
          + (portrait ? '<g transform="translate(-305 245)">' : '')
          + rect(338, 19, 334, portrait ? 64 : 77, 'panel')
          + text(505, portrait ? 42 : 47, 'i = 5     ·     j = 7     ·     k = 12', 17, 'muted')
          + text(505, portrait ? 70 : 78, op, 20, 'ink', true);
        if (portrait) g += '</g><g transform="translate(-305 216)">';
        ['R0', 'R1', '栈槽 S'].forEach((name, n) => {
          const x = 340 + n * 114, value = values[n];
          g += rect(x, 118, 102, portrait ? 85 : 104, value === '—' ? 'panel' : 'paper', value === '—' ? 'rule' : palette[n])
            + text(x + 51, portrait ? 146 : 151, name, 18, palette[n], true)
            + text(x + 51, portrait ? 185 : 199, value, 28, value === '—' ? 'muted' : 'ink', true);
        });
        g += text(505, portrait ? 232 : 263, `额外访存 · 写 ${stores} 次，读 ${loads} 次`, 18, 'ink', true)
          + text(505, portrait ? 258 : 296, '— 表示该位置可复用', 16, 'muted');
        return g + (portrait ? '</g>' : '') + '</svg>';
      }
      steps.push({title: '改写后 · ' + op, note, html: draw(false), portrait: draw(true)});
    }
    emit('重新构造冲突图', '把 c 拆成存入前的 c₁ 和重载后的 c₂。现在只剩 a—b 与 q—c₂ 两条冲突边，按图分好寄存器后再执行。');
    r0 = (k - 3) >>> 0;
    emit('c₁ ← k − 3', '先把 9 放在 R0。下一步要把它写到私有栈槽 S，暂时还不能覆盖。', ['1']);
    slot = r0; stores++; r0 = null;
    emit('store S, c₁', '栈槽接管了 9。c₁ 的寄存器生存期结束，R0 可以交给 a。');
    r0 = (i + 1) >>> 0;
    emit('a ← i + 1', '把 6 留在 R0，原来等待异或的 9 仍在栈槽里。', ['a']);
    r1 = (j ^ 2) >>> 0;
    emit('b ← j XOR 2', 'R1 保存 7 与 2 按位异或得到的 5。两个寄存器正好装下加法的两个输入。', ['a','b']);
    r0 = (r0 + r1) >>> 0; r1 = null;
    emit('q ← a + b', '读完两个输入再写结果，11 覆盖 R0 中的 6。b 已经用完，R1 可以接收重载。', ['q']);
    r1 = slot; loads++; slot = null;
    emit('c₂ ← load S', '把 9 读回 R1。现在 q 和 c₂ 必须同时留在寄存器里，图中那条冲突边正来自这里。', ['q','2']);
    r0 = (r0 ^ r1) >>> 0; r1 = null;
    emit('R0 ← q XOR c₂', '1011 XOR 1001 得到 0010，返回 2。保持原指令次序的代价是多一次栈写入和一次读回。');
  }

  const two = painter(2, raw);
  two.begin();
  two.merge();
  for (const v of 'qcab') two.push(v);
  two.pop(1);
  two.pop();
  if (!two.pop()) rewrite(two.steps);

  function noSpill(count, model, order) {
    const demo = painter(count, model);
    demo.begin();
    for (const v of order) demo.push(v);
    for (let i = 0; i < order.length; i++) demo.pop();
    return demo.steps;
  }
  window.lessonDemo({
    title: '从冲突图到寄存器',
    intro: '先看节点如何入栈，再逆序恢复。比较三角形和四环，看看两个邻居会排除几种颜色。',
    cases: [
      {label: '两色 · 改写溢出', steps: two.steps},
      {label: '三色 · 原图', steps: noSpill(3, raw, 'txabc')},
      {label: '两色 · 四环', steps: noSpill(2, square, 'pqrs')}
    ]
  });
})();
