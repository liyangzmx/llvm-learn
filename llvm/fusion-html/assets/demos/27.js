(() => {
  'use strict';
  // Each variable has one bit. No entry from the current round is read.
  const names = ['i', 'n', 's'];
  const blocks = [
    {id: 'H', code: '读 i, n', use: 3, def: 0, succ: [1, 2], x: 150, y: 91},
    {id: 'L', code: 'i = i+1', use: 1, def: 1, succ: [0], x: 78, y: 231},
    {id: 'X', code: '返回 s', use: 4, def: 0, succ: [], x: 229, y: 231}
  ];
  const rounds = [[0, 0, 0]];
  for (;;) {
    const prev = rounds[rounds.length - 1];
    const next = blocks.map(({use, def, succ}) => {
      const out = succ.reduce((mask, i) => mask | prev[i], 0);
      return use | (out & ~def);
    });
    rounds.push(next);
    if (next.every((mask, i) => mask === prev[i])) break;
  }
  const show = mask => names.filter((_, i) => mask & (1 << i)).join(',') || '∅';
  // Coordinates follow demand, opposite to execution. L→H and H→L are distinct.
  const paths = [
    [2, 0, 'M229 190 L188 134'],
    [0, 1, 'M114 133 L78 189'],
    [1, 0, 'M35 191 Q-22 91 76 91']
  ];

  function text(x, y, value, size = 17, color = 'ink', bold = false, anchor = 'middle') {
    return `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}"
      style="fill:var(--${color});font-weight:${bold ? 700 : 500}">${value}</text>`;
  }
  function rect(x, y, w, h, bg = 'paper', line = 'rule', radius = 9, stroke = 1.5) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}"
      fill="var(--${bg})" stroke="var(--${line})" stroke-width="${stroke}"/>`;
  }

  function draw(r, bit, name, portrait = false) {
    const marker = portrait ? 'd27v-' : 'd27-';
    const now = rounds[r], old = rounds[r - 1] || rounds[0];
    let svg = `<svg viewBox="0 0 ${portrait ? "400 490" : "680 306"}" role="img" aria-label="第 ${r} 轮入口活跃集。${
      blocks.map((b,i) => b.id + ' 为 ' + show(now[i])).join('，')}。箭头沿需求传播方向。"><defs>`;
    for (const c of ['muted', 'accent']) {
      svg += `<marker id="${marker}${c}" orient="auto" viewBox="0 0 10 10" markerUnits="userSpaceOnUse"
        markerWidth="12" markerHeight="12" refX="9" refY="5">
        <path d="M0 0 L10 5 L0 10Z" fill="var(--${c})"/></marker>`;
    }
    svg += '</defs>';
    if (portrait) {
      svg += text(200, 24, '逆着控制流追踪 ' + name + ' · 每轮的 IN', 18, 'ink', true)
        + '<g transform="translate(50 -15)">';
    } else {
      svg += text(150, 27, '逆着控制流追踪 ' + name, 19, 'ink', true)
        + text(504, 27, '每轮结束时的 IN', 19, 'ink', true);
    }
    for (const [from, to, d] of paths) {
      const passes = Boolean(old[from] & bit & ~blocks[to].def);
      const color = passes ? 'accent' : 'muted';
      svg += `<path d="${d}" fill="none" stroke="var(--${color})" stroke-width="${passes ? 3.5 : 1.7}"
        stroke-dasharray="${passes ? 'none' : '5 4'}" marker-end="url(#${marker}${color})"/>`;
    }
    blocks.forEach(({id, code, x, y}, i) => {
      const active = Boolean(now[i] & bit), fresh = active && !(old[i] & bit);
      svg += rect(x - 68, y - 37, 136, 74, active ? 'tint' : 'panel', fresh ? 'accent' : 'rule', 10, fresh ? 2.5 : 1.5)
        + text(x, y - 10, id + '  ' + code, 17, active ? 'accent' : 'ink', true);
      names.forEach((v, j) => {
        const live = Boolean(now[i] & (1 << j)), cx = x - 38 + 38 * j;
        if (v === name) svg += rect(cx - 14, y, 28, 27, live ? 'accent' : 'paper', live ? 'accent' : 'rule', 6);
        svg += text(cx, y + 20, live ? v : '·', 18, live && v === name ? 'paper' : live ? 'ink' : 'muted', live);
      });
    });
    if (portrait) {
      svg += '</g>' + text(200, 276, '实线表示本轮传入的需求', 16, 'muted')
        + '<g transform="translate(-299 239)">';
    }
    const cols = [353, 427, 525, 622];
    svg += rect(324, 47, 350, portrait ? 177 : 224);
    ['轮次', 'H', 'L', 'X'].forEach((h, k) => { svg += text(cols[k], 73, h, 17, 'muted', true); });
    rounds.forEach((row, j) => {
      const y = portrait ? 102 + 27 * j : 109 + 37 * j;
      if (j === r) svg += rect(329, y - (portrait ? 19 : 24), 340, portrait ? 25 : 32, 'tint', 'tint', 5);
      svg += text(cols[0], y, j, 17, j === r ? 'accent' : 'muted', j === r);
      row.forEach((set, k) => {
        const changed = j === r && j > 0 && set !== old[k];
        svg += text(cols[k + 1], y, j <= r ? show(set) : '…', 18, j > r ? 'muted' : changed ? 'accent' : 'ink', j === r);
      });
    });
    if (portrait) return svg + '</g>' + text(200, 484, '∅ 为空集，… 表示尚未计算', 15, 'muted') + '</svg>';
    return svg + text(150, 296, '实线表示本轮传入的需求', 16, 'muted')
      + text(500, 296, '∅ 为空集，… 表示尚未计算', 16, 'muted') + '</svg>';
  }
  const focus = [
    ['s', 'X 先提出需求', 'X 返回 s，所以 X 的入口需要 s。H 仍查第 0 轮的 X，暂时看不到这个需求。',
      '从 X 传到 H', 'H 合并第 1 轮 L 的 i 和 X 的 s，再加上自身读取的 i、n。此时 L 只能查到旧的 H。',
      '从 H 传到 L', 'L 的出口需要 i、n、s。赋值只覆盖 i，s 必须原样保留到下一次判断。'],
    ['n', '只有 H 读取 n', 'H 用 n 检查循环条件。L 第一次查询 H 时用的是空集，因此 n 还没有传到 L。',
      'L 要为下一轮保留 n', 'L 自己没有读取 n，但它的后继 H 会读。L 不会改写 n，因此 n 从出口传到入口。',
      'n 已稳定，全表仍在变化', 'n 从 L 再传回 H，H 本来就需要 n。与此同时 L 新增 s，不能只靠 n 这一位停机。'],
    ['i', '先读后写也需要旧 i', 'H 检查 i。L 的右侧也读取 i，即使左侧定义了新 i，旧值仍属于 L 的 USE。',
      'L 先删再加', '从 H 传回的 i 被 L 的定义接管，故 H 到 L 的需求箭头仍是虚线。L 的入口 i 来自它自己的读取。',
      'i 没变，s 还在传', 'L 的 DEF 只去掉出口 i，随后 USE 又补回旧 i。n 和 s 都穿过了 L。']
  ];
  window.lessonDemo({
    title: '沿回边追踪活跃变量',
    intro: '选一个变量，观察它在哪一轮进入各块。图中的箭头指向需要保留旧值的前驱。',
    cases: focus.map(([name, ...explanation]) => {
      const bit = 1 << names.indexOf(name);
      return {
        label: '追踪 ' + name,
        steps: rounds.map((_, r) => {
          const [title, note] = r === 0
            ? ['把三个入口都清空', '每一轮先读完整的旧表，再同时写入新表。框中的点表示当前入口还没有这个变量。']
            : r === rounds.length - 1
              ? ['全表连续两轮相等', 'H、L 都需要 i、n、s，X 只需要 s。最后一次复算没有改变任何一位，可以停止。']
              : explanation.slice(2 * r - 2, 2 * r);
          return {title: '第 ' + r + ' 轮 · ' + title, note, html: draw(r, bit, name), portrait: draw(r, bit, name, true)};
        })
      };
    })
  });
})();
