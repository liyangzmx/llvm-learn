(() => {
  'use strict';
  // Flat constant domain. A missing operand and an arbitrary input have different meanings.
  const bottom = '⊥', top = '⊤';
  function join(a, b) {
    if (a === bottom) return b;
    if (b === bottom || a === b) return a;
    return top;
  }
  function lift(value, operation) {
    return value === bottom || value === top ? value : operation(value);
  }
  const show = value => value === true ? '真' : value === false ? '假' : String(value);
  const boxes = [
    ['E', 164, 31], ['A', 83, 113], ['B', 245, 113],
    ['J', 164, 195], ['R', 83, 277], ['S', 245, 277]
  ];
  const edges = [
    ['EA', 139, 57, 106, 85], ['EB', 189, 57, 222, 85],
    ['AJ', 106, 139, 139, 167], ['BJ', 222, 139, 189, 167],
    ['JR', 139, 221, 106, 249], ['JS', 189, 221, 222, 249]
  ];

  function text(x, y, value, size = 17, color = 'ink', bold = false, anchor = 'middle') {
    return `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}"
      style="fill:var(--${color});font-weight:${bold ? 700 : 500}">${value}</text>`;
  }
  function rect(x, y, w, h, bg = 'paper', line = 'rule', radius = 9, stroke = 1.5) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}"
      fill="var(--${bg})" stroke="var(--${line})" stroke-width="${stroke}"/>`;
  }

  function render(active, state, marked, fresh, changed, rhs, expr, portrait = false) {
    const marker = portrait ? 'd36v-' : 'd36-';
    const compactY = {E:23, A:80, B:80, J:137, R:194, S:194};
    const lines = [
      ['k','3 − 1'], ['c',rhs.unknown ? '外部参数' : 'k = 2 ?'], ['x','k + 5'], ['y', String(rhs.y)],
      ['t','φ(x, y)'], ['q','t ＜ 8 ?'], ['result','返回值']
    ];
    const nodes = {
      E: '判断 c', A: 'x = k + 5', B: 'y = ' + rhs.y, J: '合并 t',
      R: '返回 t+1', S: '返回 0'
    };
    const known = [...marked].map(edge => edge.split('').join('→')).join('、') || '无';
    const evidence = lines.map(([key]) => (key === 'result' ? '返回值' : key) + ' 为 ' + show(state[key])).join('，');
    let svg = `<svg viewBox="0 0 ${portrait ? '400 485' : '680 359'}" role="img" aria-label="当前块 ${active}。已标记的边有 ${known}。${evidence}。"><defs>`;
    for (const color of ['accent','teal','muted']) {
      svg += `<marker id="${marker}${color}" orient="auto" viewBox="0 0 10 10"
        markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" refX="9" refY="5">
        <path d="M0 0 L10 5 L0 10Z" fill="var(--${color})"/></marker>`;
    }
    svg += '</defs>';
    if (portrait) svg += '<g transform="translate(36 0)">';
    for (const [key, x, start, u, end] of edges) {
      const y = portrait ? compactY[key[0]] + 19 : start;
      const v = portrait ? compactY[key[1]] - 21 : end;
      const ok = marked.has(key), color = fresh.includes(key) ? 'accent' : ok ? 'teal' : 'muted';
      svg += `<path d="M${x} ${y} L${u} ${v}" stroke="var(--${color})" stroke-width="${ok ? 3.5 : 1.6}"
        stroke-dasharray="${ok ? 'none' : '4 4'}" marker-end="url(#${marker}${color})"/>`;
    }
    for (const [id, x, wideY] of boxes) {
      const y = portrait ? compactY[id] : wideY, half = portrait ? 17 : 24;
      const current = id === active;
      const reached = id === 'E' || [...marked].some(edge => edge.endsWith(id));
      const color = current ? 'accent' : reached ? 'teal' : 'muted';
      svg += rect(x - 72, y - half, 144, 2 * half, current ? 'tint' : reached ? 'paper' : 'panel',
          reached ? color : 'rule', 10, current ? 2.5 : 1.5)
        + text(x - 51, y + 7, id, 19, color, true)
        + text(x + 14, y + 6, nodes[id], 17, current ? 'accent' : reached ? 'ink' : 'muted', current);
    }
    if (portrait) svg += '</g><g transform="translate(-304 215)">';
    svg += rect(336, 7, 336, portrait ? 207 : 294)
      + text(376, 33, '名字', 16, 'muted', true)
      + text(494, 33, '来源', 16, 'muted', true)
      + text(607, 33, '当前证据', 16, 'muted', true);
    lines.forEach(([name, source], i) => {
      const y = portrait ? 58 + i * 24 : 69 + i * 36, moved = changed.includes(name);
      if (moved) svg += rect(342, y - (portrait ? 18 : 24), 324, portrait ? 23 : 32, 'tint', 'tint', 5);
      svg += text(376, y, name === 'result' ? '出口' : name, 18, 'ink', true)
        + text(494, y, source, 17, 'muted')
        + text(607, y, show(state[name]), 19, moved ? 'accent' : state[name] === bottom ? 'muted' : 'ink', true);
    });
    if (portrait) return svg + '</g>' + rect(8, 438, 384, 40, 'panel')
      + text(200, 464, expr, 16, 'ink', true) + '</svg>';
    return svg + rect(9, 313, 663, 40, 'panel')
      + text(340, 340, expr, 18, 'ink', true) + '</svg>';
  }

  function run(label, unknown, y) {
    const state = {k:bottom, c:bottom, x:bottom, y:bottom, t:bottom, q:bottom, result:bottom};
    const marked = new Set(), steps = [];
    function advance(block, values, edges, expr, title, note) {
      const changed = [];
      for (const [key, next] of Object.entries(values)) {
        const value = join(state[key], next);
        if (value !== state[key]) changed.push(key);
        state[key] = value;
      }
      const fresh = edges.filter(e => !marked.has(e));
      for (const edge of fresh) marked.add(edge);
      const draw = portrait => render(block, state, marked, fresh, changed, {unknown, y}, expr, portrait);
      steps.push({title, note, html: draw(false), portrait: draw(true)});
    }
    function branch(test, yes, no) {
      if (test === bottom) return [];
      if (test === top) return [yes, no];
      return [test ? yes : no];
    }
    advance('E', {}, [], '⊥  还没有证据      ·      ⊤  不能保证是单个常量', '只把入口放入工作表',
      unknown ? '练习中 c 改为未知的外部参数。两条来路是否给出同一个值，要等到处理它们时才知道。'
        : '先不使用任何尚未到达的定义。B 虽然写着 9，此时还没有把它送到 J 的证据。');
    const k = 3 - 1, c = unknown ? top : k === 2;
    advance('E', {k, c}, branch(c, 'EA', 'EB'), unknown ? 'c = ⊤    ⇒    E→A、E→B' : 'k = 2    ⇒    c 为真    ⇒    E→A',
      '先求入口的条件', unknown ? '外部布尔参数可能真也可能假。两条边都要标记。为了观察中间结果，先处理 A 一路，暂缓处理 B。'
        : '折叠 3 − 1 后，比较 2 和 2，只有 E→A 需要标记。');
    advance('A', {x:state.k + 5}, ['AJ'], 'x = 2 + 5 = 7    ⇒    A→J', 'A 把 7 送到 J',
      'A 无条件跳往 J。此时进入 J 的可执行边只有 A→J，第一次计算 φ 时只看 x。');

    function mergeAndBranch() {
      const knownB = marked.has('BJ');
      const t = join(marked.has('AJ') ? state.x : bottom, knownB ? state.y : bottom);
      const updated = knownB && t !== state.t;
      advance('J', {t}, [], knownB ? `t = 7 ⊔ ${y} = ${show(t)}` : 't = φ([7, A]) = 7',
        knownB ? '把第二条入边也算进去' : 'J 只取已经到达的输入',
        !knownB ? 'B→J 尚未标记。按边收集的证据只有 7。'
          : updated ? '7 与 9 不同，合并升到顶。使用 t 的比较和返回指令都要重新检查。'
            : '7 与 7 合并仍是 7。即使 c 的值未知，也能证明 t 恒为 7。');
      if (knownB && !updated) return;
      const q = lift(t, value => value < 8);
      advance('J', {q}, branch(q, 'JR', 'JS'), q === top ? 'q = ⊤    ⇒    保留 J→R、J→S' : '7 ＜ 8    ⇒    q 为真    ⇒    J→R',
        '让 t 决定第二个分支', q === top ? '此前保留的 J→R 不撤回，还需加上 J→S。两条路径的具体返回值可以不同。'
          : '用当前的 7 折叠比较，加入 J→R。J→S 还没有被标记。');
      const result = lift(t, value => value + 1);
      advance('R', {result}, [], result === top ? 'R 中的 t 已升到 ⊤，t + 1 也为 ⊤' : 'R 中的返回值为 7 + 1 = 8',
        knownB ? '重新核对 R' : unknown ? '暂时得出 8' : '返回值稳定为 8',
        knownB ? '本例的常量域没有为 R 单独细分 t。真实运行中走到 R 的那支返回 8，当前分析只能给出顶。'
          : unknown ? '工作表中仍有 B 未处理。现在就把程序永久改成返回 8，可能错删后面的路径。'
            : '所有已标记的边与值都处理完了。B 和 S 无可执行入边，返回值可以替换成 8。');
    }
    mergeAndBranch();
    if (marked.has('EB')) {
      advance('B', {y}, ['BJ'], `y = ${y}    ⇒    B→J`, '处理暂缓的另一条路',
        'B 直接跳到 J。即使 J 已经处理过，新增的入边仍会触发一次 φ 重算。');
      mergeAndBranch();
      if (marked.has('JS')) {
        advance('S', {result:0}, [], '两条真实路径分别返回 8 和 0', '保留两个出口',
          'A 一路使 t 为 7，进入 R 返回 8。B 一路使 t 为 9，进入 S 返回 0。不存在覆盖两者的单个常量。');
      } else {
        advance('R', {}, [], '两支都给 7，返回值稳定为 8', '未知分支也能保留常量',
          '没有新的边或数值需要处理。两条路径都得到 t = 7，因此最终仍然只走 J→R。');
      }
    }
    return {label, steps};
  }
  window.lessonDemo({
    title: '让常量与控制流互相验证',
    intro: '实线是已经标记的边，虚线是尚未标记的边。选未知条件，观察后来到达的值会不会推翻第一次判断。',
    cases: [run('正文 · c 恒真', false, 9), run('c 未知 · 7 和 9', true, 9), run('c 未知 · 两个 7', true, 7)]
  });
})();
