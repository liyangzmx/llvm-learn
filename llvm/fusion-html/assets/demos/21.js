(() => {
  'use strict';

  const a = [3, -2, 0, 5];
  const text = (x, y, value, size = 18, color = 'ink', bold = false, anchor = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}"
      style="fill:var(--${color});font-weight:${bold ? 700 : 500}">${value}</text>`;
  const box = (x, y, w, h, fill, line = fill, stroke = 1) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7"
      fill="var(--${fill})" stroke="var(--${line})" stroke-width="${stroke}"/>`;
  // Node indices are instruction numbers. Keep fallthrough jumps 1, 4, 6 visible.
  const nodes = [
    [16, 44, 196, 'i &lt; n ?'], [274, 44, 125, 'goto 5'],
    [16, 110, 196, 'v = a[i]'], [16, 176, 196, 'v &gt; 0 ?'],
    [274, 176, 125, 'goto 5'], [462, 110, 202, 'force != 0 ?'],
    [535, 211, 129, 'goto 8'], [16, 275, 196, '执行动作'],
    [462, 275, 202, '继续']
  ];
  const edges = [
    [0, 1, 'M213 63H271', '假', 244, 55],
    [0, 2, 'M114 83V107', '真', 136, 102],
    [1, 5, 'M400 63H555Q563 63 563 71V107'],
    [2, 3, 'M114 149V173'],
    [3, 4, 'M213 195H271', '假', 244, 187],
    [3, 7, 'M114 215V272', '真', 136, 249],
    [4, 5, 'M400 195H422Q430 195 430 187V137Q430 129 438 129H459'],
    [5, 6, 'M600 149V208', '假', 620, 185],
    [5, 7, 'M490 149V238Q490 246 482 246H194Q186 246 186 254V272', '真', 336, 236],
    [6, 8, 'M600 250V272'],
    [7, 8, 'M213 294H459']
  ];

  function graph(i, force, path, value) {
    const current = path[path.length - 1];
    const id = 'd21-' + [i, force, current].join('-');
    const load = value === undefined ? '未读数组' : `v = a[${i}] = ${value}`;
    const route = path.join(' → ');
    let svg = `<svg viewBox="0 0 680 356" role="img"
      aria-label="i 为 ${i}，n 为 4，force 为 ${force}。${load}。访问顺序 ${route}。"><defs>`;
    for (const color of ['muted', 'teal']) {
      svg += `<marker id="${id}-${color}" orient="auto" viewBox="0 0 12 12" markerWidth="11"
        markerHeight="11" markerUnits="userSpaceOnUse" refX="11" refY="6">
        <path d="M0 0 L12 6 L0 12Z" fill="var(--${color})"/></marker>`;
    }
    svg += '</defs>' + text(114, 26, `i = ${i}，n = ${a.length}`, 18, 'ink', true)
      + text(336, 26, load, 18, value === undefined ? 'muted' : 'teal', true)
      + text(563, 26, `force = ${force}`, 18, 'ink', true);
    for (const [source, target, curve, label, x, y] of edges) {
      const k = path.indexOf(source);
      const used = k >= 0 && path[k + 1] === target;
      const color = used ? 'teal' : 'muted';
      svg += `<path d="${curve}" stroke="var(--${color})" fill="none" stroke-width="${used ? 4 : 1.6}"
        marker-end="url(#${id}-${color})"/>`;
      if (label) svg += text(x, y, label, 16, color, used);
    }
    nodes.forEach(([x, y, w, name], index) => {
      const active = index === current, visited = path.includes(index);
      const color = active ? 'accent' : visited ? 'teal' : 'muted';
      svg += box(x, y, w, 38, active ? 'tint' : visited ? 'panel' : 'paper', visited ? color : 'rule', active ? 3.5 : 1.7)
        + text(x + 19, y + 25, index, 17, color, true)
        + text(x + w / 2 + 13, y + 25, name, 17, active ? 'accent' : 'ink', visited);
    });
    return svg + text(340, 346, '已执行   ' + route, 18, 'teal', true) + '</svg>';
  }

  function run(i, force) {
    const steps = [], path = [];
    let value;
    function visit(pc, title, note) {
      path.push(pc);
      steps.push({title: `第 ${pc} 条　${title}`, note, html: graph(i, force, path, value)});
    }
    const inBounds = i < a.length; // All preset indices are nonnegative.
    visit(0, '先检查下标', inBounds
      ? `${i} 小于 ${a.length}，真出口指向第 2 条。此时还没有读取数组。`
      : `i 和 n 都是 ${i}。比较为假，顺序执行第 1 条，不能读取 a[${i}]。`);
    if (inBounds) {
      value = a[i];
      visit(2, '读取数组元素', `下标从 0 开始，数组 {3, -2, 0, 5} 的 a[${i}] 为 ${value}。先保存到 v，再做比较。`);
      visit(3, '判断元素是否为正', value > 0
        ? '与运算两侧都为真，整个或表达式已经为真。直接跳到 7，连 force 也不用判断。'
        : `${value} 不大于 0。左边的与运算为假，顺序执行第 4 条。`);
      if (value <= 0) visit(4, '左边为假，转到 5', '这里只能确定与运算的结果。还要看或运算右边的 force，才能决定是否执行动作。');
    } else {
      visit(1, '越过数组读取，转到 5', '与运算的左操作数为假，右操作数无需计算。或运算仍有可能为真。');
    }
    const left = inBounds && value > 0;
    if (!left) {
      visit(5, '判断 force', force
        ? 'force 非零，或运算成立。第 5 条的真出口也通向 7。'
        : 'force 等于 0。或运算两边都为假，顺序执行第 6 条。');
      if (!force) visit(6, '沿假出口越过动作', '第 6 条是一条无条件跳转，目标是继续点 8。');
    }
    const taken = left || force !== 0;
    if (taken) visit(7, '执行一次真分支动作', `这次从第 ${left ? 3 : 5} 条跳来。执行完动作，再顺序到达第 8 条。`);
    visit(8, taken ? '条件为真，动作已执行' : '条件为假，动作已跳过',
      '两种结果都能到达继续点。' + (!inBounds ? '这条路径没有读取数组。'
        : left ? '这条路径没有求值 force。' : '这条路径既读取了数组，也判断了 force。'));
    return {label: `i=${i}，force=${force}`, steps};
  }

  function patching() {
    const instructions = ['if i &lt; n goto', 'goto', 'v = a[i]', 'if v &gt; 0 goto', 'goto',
      'if force != 0 goto', 'goto', '执行动作', '继续'];
    const stages = [
      [2, [], [0], [1], '产生第一个比较', '两张表里保存的是待填指令的编号。第 0 条在真时跳转，第 1 条在假时跳转。'],
      [5, [[0, 2]], [3], [1, 4], '连接与运算', '只有下标检查通过才能去 2。两个假出口 1 和 4 都还要等待后续安排。'],
      [7, [[1, 5], [4, 5]], [3, 5], [6], '连接或运算', '把 1 和 4 都填成去 5。第 3 条和第 5 条任一为真，都应该去动作入口。'],
      [9, [[3, 7], [5, 7], [6, 8]], [], [], '补齐真假出口', '真出口填 7，假出口填 8。切回任一输入，沿图核对这些编号。']
    ];
    const targets = new Map();
    const show = list => list.length ? '{' + list.join(', ') + '}' : '∅';
    const steps = stages.map(([count, changes, yes, no, title, note]) => {
      changes.forEach(([pc, goal]) => targets.set(pc, goal));
      const fills = changes.map(([pc, goal]) => pc + ' → ' + goal).join('，') || '暂不回填';
      let svg = `<svg viewBox="0 0 680 356" role="img" aria-label="${title}，${fills}。待填真出口 ${show(yes)}，待填假出口 ${show(no)}。">`;
      svg += box(14, 8, 336, 337, 'paper', 'rule', 1.4)
        + text(40, 37, '号', 17, 'muted', true)
        + text(163, 37, '指令', 17, 'muted', true)
        + text(310, 37, '目标', 17, 'muted', true);
      instructions.slice(0, count).forEach((s, pc) => {
        const y = 70 + 32 * pc;
        const fresh = changes.some(([source]) => source === pc);
        if (fresh) svg += box(19, y - 22, 326, 29, 'tint', 'accent', 1.5);
        svg += text(40, y, pc, 17, 'muted', true) + text(80, y, s, 17, 'ink', fresh, 'start');
        if (s.endsWith('goto')) svg += text(310, y, targets.get(pc) ?? '_', 19, fresh ? 'accent' : 'teal', true);
      });
      ['本次回填', '待填真出口', '待填假出口'].forEach((label, k) => {
        const y = 8 + k * 115;
        svg += box(368, y, 298, 107, 'panel') + text(517, y + 35, label, 17, 'muted', true)
          + text(517, y + 76, [fills, show(yes), show(no)][k], k ? 21 : 18, k ? 'teal' : 'accent', true);
      });
      return {title, note, html: svg + '</svg>'};
    });
    return {label: '回填目标', steps};
  }

  window.lessonDemo({
    title: '沿真假出口追踪短路求值',
    intro: '选一组输入，沿粗线核对执行顺序。切到“回填目标”，观察编译时怎样补齐跳转指令。',
    cases: [run(4, 1), run(3, 0), run(1, 0), run(1, 1), patching()]
  });
})();
