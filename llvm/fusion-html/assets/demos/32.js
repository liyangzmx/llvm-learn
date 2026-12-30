(() => {
  'use strict';
  const fmt = v => v == null ? '—' : String(v).replace('-', '−');
  const blocks = [
    ['E', 99, 28, '入口'], ['H', 99, 101, 'φ × 2'], ['X', 254, 101, '返回'],
    ['T', 99, 180, '读取'], ['P', 254, 180, '相加'], ['L', 99, 259, 'φ']
  ];
  const edges = [
    ['EH', 'M99 50 V75'], ['HT', 'M99 123 V154'], ['HX', 'M155 101 H194'],
    ['TP', 'M155 180 H194'], ['TL', 'M99 202 V233'],
    ['PL', 'M254 202 V249 Q254 259 244 259 H159'],
    ['LH', 'M43 259 H18 Q8 259 8 249 V111 Q8 101 18 101 H39']
  ];

  function text(x, y, value, size = 17, color = 'ink', bold = false, anchor = 'middle') {
    return `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}"
      style="fill:var(--${color});font-weight:${bold ? 700 : 500}">${value}</text>`;
  }
  function rect(x, y, w, h, bg = 'paper', line = 'rule', radius = 9, stroke = 1.5) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}"
      fill="var(--${bg})" stroke="var(--${line})" stroke-width="${stroke}"/>`;
  }

  // Keep full-size type and shorten the space between successive blocks.
  const compactY = {E:24, H:83, X:83, T:142, P:142, L:201};
  const compactEdges = {
    EH:'M99 42 V61', HT:'M99 101 V120', HX:'M155 83 H194',
    TP:'M155 142 H194', TL:'M99 160 V179',
    PL:'M254 160 V191 Q254 201 244 201 H159',
    LH:'M43 201 H18 Q8 201 8 191 V93 Q8 83 18 83 H39'
  };
  function draw(values, rows, edge, expr, portrait = false) {
    const marker = portrait ? 'd32v-' : 'd32-';
    const current = edge.slice(-1), prev = edge.slice(0, -1);
    let svg = `<svg viewBox="0 0 ${portrait ? '400 488' : '680 354'}" role="img" aria-label="${prev ? prev + ' 进入 ' : ''}${current}。${expr}">
      <defs>`;
    for (const color of ['accent','muted']) {
      svg += `<marker id="${marker}${color}" orient="auto" viewBox="0 0 10 10"
        markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" refX="9" refY="5">
        <path d="M0 0 L10 5 L0 10Z" fill="var(--${color})"/></marker>`;
    }
    svg += '</defs>';
    if (portrait) svg += '<g transform="translate(40 0)">';
    for (const [key, path] of edges) {
      const active = key === edge, color = active ? 'accent' : 'muted';
      svg += `<path d="${portrait ? compactEdges[key] : path}" fill="none" stroke="var(--${color})" stroke-width="${active ? 4 : 1.6}"
        stroke-dasharray="${active ? 'none' : '5 4'}" marker-end="url(#${marker}${color})"/>`;
    }
    for (const [key, x, wideY, action] of blocks) {
      const active = current === key, y = portrait ? compactY[key] : wideY;
      const half = portrait ? 17 : 21;
      svg += rect(x - 55, y - half, 110, 2 * half, active ? 'tint' : 'paper',
        active ? 'accent' : key === prev ? 'teal' : 'rule', 9, active || key === prev ? 2.5 : 1.5)
        + text(x - 31, y + 7, key, 20, active ? 'accent' : key === prev ? 'teal' : 'ink', true)
        + text(x + 16, y + 6, action, 17, active ? 'accent' : 'ink', active);
    }
    const input = 'a = [' + values.map(fmt).join(', ') + ']';
    svg += text(251, portrait ? 22 : 35, 'n = ' + values.length, 19, 'ink', true)
      + text(209, portrait ? 184 : 238, '%added', 16, 'muted')
      + text(139, portrait ? 178 : 223, '%s', 16, 'muted');
    if (portrait) {
      svg += text(251, 46, input, 17, 'ink', true) + '</g><g transform="translate(-301 177)">';
    } else svg += text(500, 34, input, 19, 'ink', true);
    svg += rect(329, 54, 344, portrait ? 184 : 226);
    const cols = [360, 422, 482, 551, 632];
    ['%i', '%s', '%v', '入 L', 'carry'].forEach((key, j) => {
      svg += text(cols[j], 80, key, 16, 'muted', true);
    });
    rows.forEach((row, j) => {
      const y = portrait ? 109 + 29 * j : 115 + 37 * j, last = j === rows.length - 1;
      if (last) svg += rect(335, y - (portrait ? 21 : 24), 332, portrait ? 27 : 32, 'tint', 'tint', 5);
      const values = [fmt(row.i), fmt(row.s), fmt(row.v), row.pred ? row.pred + '→L' : '—', fmt(row.carry)];
      const hot = {H:[0,1], T:[2], P:[], L:[3,4], X:[1]}[current];
      values.forEach((v, col) => {
        const marked = last && hot.includes(col);
        svg += text(cols[col], y, v, 17, marked ? 'accent' : v === '—' ? 'muted' : 'ink', marked);
      });
    });
    if (!rows.length) {
      svg += text(500, 162, '每次进入 H 增加一行', 18, 'muted')
        + text(500, 193, '未执行的读取或赋值记作 —', 16, 'muted');
    }
    const route = prev ? prev + ' → ' + current : '开始';
    if (portrait) {
      svg += '</g>' + rect(8, 426, 384, 55, 'panel')
        + text(200, 447, route, 17, 'accent', true)
        + text(200, 472, expr, 17, 'ink', true);
    } else {
      svg += rect(8, 297, 665, 49, 'panel', 'rule')
        + text(66, 328, route, 19, 'accent', true)
        + text(393, 328, expr, 18, 'ink', true);
    }
    return svg + '</svg>';
  }

  function trace(values, label) {
    const rows = [], steps = [];
    const visit = (edge, expr, title, note) => {
      steps.push({title, note, html: draw(values, rows, edge, expr), portrait: draw(values, rows, edge, expr, true)});
    };
    visit('E', 'E 直接跳转到 H', '从入口块出发',
      '先找 H 的两条入边。第一次从 E 来，以后才可能从 L 带着上轮的结果回来。');
    let from = 'E', next, carry;
    for (;;) {
      // Take both header operands from the same predecessor before reading the array.
      const [i, s] = from === 'E' ? [0, 0] : [next, carry];
      const row = {i, s};
      rows.push(row);
      const more = i < values.length;
      visit(from + 'H',
        from === 'E' ? '(%i, %s) = (0, 0)' : `(%i, %s) = (%next, %carry) = (${i}, ${s})`,
        `第 ${rows.length} 次进入 H · ${more ? '继续循环' : '到达边界'}`,
        (from === 'E' ? '两条 φ 都取 E 提供的零。' : '两条 φ 同时接收 L 刚交来的下标与部分和。')
          + (more ? `${i} 小于 ${values.length}，下一步可以读取数组。`
            : `i 和 n 都是 ${i}，条件失败，不能读取 a[${i}]。`));
      if (!more) {
        visit('HX', `ret i32 %s  →  ${s}`, `X 返回 ${s}`,
          `H 执行了 ${rows.length} 次，T 只执行了 ${values.length} 次。最后一行直接退出，既没有加载，也没有执行 L 的 φ。`);
        break;
      }

      const v = values[i];
      row.v = v;
      visit('HT', `%v = a[${i}] = ${fmt(v)}`, 'T 检查本轮元素',
        v > 0 ? `${v} 大于零，进入 P。%s 仍为 ${s}，新值要等加法执行后才产生。`
          : `${fmt(v)} 不大于零，直接前往 L。本轮不会产生 %added。`);
      const pred = v > 0 ? 'P' : 'T';
      let added;
      if (pred === 'P') {
        added = s + v;
        visit('TP', `%added = ${s} + ${v} = ${added}`, 'P 定义新的名字',
          `加法得到 %added。表中的 %s 仍是进入 H 时的 ${s}，没有被这次加法改写。`);
      }
      // The inactive incoming value is never evaluated by phi.
      carry = pred === 'P' ? added : s;
      next = i + 1;
      Object.assign(row, {pred, carry});
      const source = pred === 'P' ? '%added' : '%s';
      visit(pred + 'L', `%carry ← ${source} = ${carry}     ·     %next = ${next}`,
        `L 沿 ${pred}→L 选择 ${source}`,
        (pred === 'P' ? '走过 P，φ 接收加法结果。' : '跳过 P，φ 只读当前的 %s，不会沿用以前的 %added。')
          + `下一次 H 将收到 (${next}, ${carry})。`);
      from = 'L';
    }
    return {label, steps};
  }

  window.lessonDemo({
    title: '沿入边选择 φ 的值',
    intro: '实线标出刚走过的边。进入 L 之前，先猜它会接收 %s 还是 %added。',
    cases: [trace([3, -2, 0, 5], '正文 · 四个元素'), trace([-4, 7, -1], '练习 · 三个元素'), trace([], '空数组')]
  });
})();
