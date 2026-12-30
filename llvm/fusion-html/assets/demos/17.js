(() => {
  'use strict';

  const text = (x, y, value, size = 18, color = 'ink', bold = false, anchor = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}"
      style="fill:var(--${color});font-weight:${bold ? 700 : 500}">${value}</text>`;
  const box = (x, y, w, h, fill, line = fill, stroke = 1) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"
      fill="var(--${fill})" stroke="var(--${line})" stroke-width="${stroke}"/>`;

  function trace(innerY) {
    const code = ['{', 'int x = 3;', 'int y = x;', '{', 'int x = y + 1;'];
    if (innerY) code.push('int y = x;');
    code.push('y = x + 2;', '}', 'return x + y;', '}');
    const steps = [], entries = [], visible = {}, undo = [];
    // Keep the simulated values separate. An assignment never appends to undo.
    const values = new Map();
    function declare(name, initialize) {
      const id = 'd' + (entries.length + 1);
      undo.push({name, old: visible[name]});
      visible[name] = id;
      entries.push({name, id});
      values.set(id, initialize());
    }
    function leave() {
      let change;
      while ((change = undo.pop()) !== null) {
        values.delete(visible[change.name]);
        visible[change.name] = change.old;
      }
    }
    function draw(focus, portrait) {
      const line = steps.length;
      const log = undo.map(u => u ? u.name + ' → ' + (u.old || '无') : '⊥');
      const mapping = name => name + ' → ' + (visible[name] || '无');
      const records = entries.map(({name, id}) =>
        [id, name, !values.has(id) ? '已退出' : visible[name] === id ? '可见' : '被遮蔽', values.get(id) ?? '—']);
      let svg = `<svg viewBox="0 0 ${portrait ? '400 480' : '680 354'}" role="img"
        aria-label="${code[line]} 处理后，${mapping('x')}，${mapping('y')}。声明、可见性和执行值为 ${records.map(r => r.join(' ')).join('，') || '空'}。撤销日志 ${log.join('，')}。">`;
      svg += portrait ? box(10, 4, 380, 216, 'panel') : box(10, 7, 242, 264, 'panel');
      code.forEach((stmt, i) => {
        const active = i === line;
        const indent = i === 0 || i === code.length - 1 ? 0 : i >= 4 && i < code.length - 3 ? 2 : 1;
        const y = portrait ? 23 + i * 21 : 32 + i * 25;
        if (active) svg += portrait ? box(15, y - 16, 370, 21, 'tint', 'accent', 1.6)
          : box(15, y - 19, 232, 26, 'tint', 'accent', 1.8);
        svg += text(28 + 20 * indent, y, stmt, 17, active ? 'accent' : 'ink', active, 'start');
      });
      if (portrait) {
        svg += text(100, 243, mapping('x'), 19, 'teal', true)
          + text(300, 243, mapping('y'), 19, 'teal', true)
          + box(10, 251, 380, 131, 'paper', 'rule', 1.5)
          + box(11, 252, 378, 27, 'panel');
      } else svg += text(364, 32, mapping('x'), 20, 'teal', true)
        + text(565, 32, mapping('y'), 20, 'teal', true)
        + box(267, 49, 402, 183, 'paper', 'rule', 1.5)
        + box(268, 50, 400, 36, 'panel');
      const columns = portrait ? [54, 135, 230, 334] : [313, 404, 508, 614];
      ['声明', '拼写', '查找状态', '执行值'].forEach((h, i) => {
        svg += text(columns[i], portrait ? 272 : 74, h, 16, 'muted', true);
      });
      records.forEach((r, i) => {
        const active = r[0] === focus;
        const y = portrait ? 298 + i * 25 : 111 + 35 * i;
        if (active) svg += portrait ? box(14, y - 17, 372, 23, 'tint', 'accent', 1.5)
          : box(272, y - 23, 392, 32, 'tint', 'accent', 1.6);
        r.forEach((s, k) => {
          const color = active ? 'accent' : k === 2 && s === '可见' ? 'teal' : r[2] === '已退出' ? 'muted' : 'ink';
          svg += text(columns[k], y, s, 17, color, active || !k);
        });
      });
      if (!entries.length) svg += text(portrait ? 200 : 468, portrait ? 335 : 163, '还没有局部声明', 17, 'muted');
      const result = line === code.length - 2;
      const caption = result
        ? `返回 ${values.get(visible.x)} + ${values.get(visible.y)} = ${values.get(visible.x) + values.get(visible.y)}`
        : '上方按名字查找，表内按声明保存值';
      svg += text(portrait ? 200 : 468, portrait ? 406 : 261, caption, result ? 20 : 16, result ? 'accent' : 'muted', result)
        + text(15, portrait ? 431 : 300, '撤销日志', 17, 'ink', true, 'start')
        + text(portrait ? 100 : 118, portrait ? 431 : 300, '从左往右压入，遇到 ⊥ 就是块边界', 16, 'muted', false, 'start');
      let cursor = portrait ? 10 : 15;
      const logTop = portrait ? 438 : 312;
      log.forEach(u => {
        const width = portrait ? (u === '⊥' ? 31 : 73) : (u === '⊥' ? 45 : 111);
        svg += box(cursor, logTop, width, 34, u === '⊥' ? 'panel' : 'paper', 'rule', 1.5)
          + text(cursor + width / 2, logTop + 23, u, portrait ? 16 : 17, u === '⊥' ? 'muted' : 'ink', true);
        cursor += width + (portrait ? 5 : 9);
      });
      return svg + '</svg>';
    }
    function frame(title, note, focus = '') {
      steps.push({title, note, html: draw(focus, false), portrait: draw(focus, true)});
    }

    undo.push(null);
    frame('进入函数体，先放一个界标', '上方两条映射用于编译时查名字。执行值一栏单独模拟这次调用。');
    declare('x', () => 3);
    frame('外层 x 对应 d1', '登记 x 之前没有同名声明，所以日志记下 x → 无。数字 3 写入 d1 对应的对象。', 'd1');
    declare('y', () => values.get(visible.x));
    frame('登记 d2，用外层 x 初始化 y', '右边的 x 查到 d1。把 3 复制给 d2 后，两个对象各自保存一个值。', 'd2');
    undo.push(null);
    frame('进入内层，查找结果暂时不变', '新的界标划出撤销范围。内层尚未声明任何名字，向外仍能找到 d1 和 d2。');
    declare('x', () => values.get(visible.y) + 1);
    frame('内层 x 遮住 d1', '先记下原来的 x → d1，再把 x 指向 d3。此时 y 仍指向 d2，因此内层 x 得到 3 + 1。', 'd3');
    if (innerY) {
      declare('y', () => values.get(visible.x));
      frame('再用 d4 遮住外层 y', '这次新增一条声明。初始化读取内层 x 的 4，外层 d2 仍保存 3。', 'd4');
    }
    values.set(visible.y, values.get(visible.x) + 2);
    frame('赋值写入 ' + visible.y + '，日志不动',
      `右边读 d3 的 4，左边查到${innerY ? '内层 d4' : '外层 d2'}。给已有对象写入 6 不会增加声明。`, visible.y);
    leave();
    frame('退到界标，恢复外层映射', innerY
      ? '先恢复 y → d2，再恢复 x → d1。刚写过的 6 属于 d4，外层 y 依然为 3。'
      : '撤销 x 的遮蔽。y 从未改变绑定，写入 d2 的 6 也保留下来。');
    frame('返回 ' + (values.get(visible.x) + values.get(visible.y)),
      '这里的 x 和 y 都绑定到外层。' + (innerY
        ? '内层改动的是另一个 y，所以得到 3 + 3。'
        : '内层改动的正是这里的 y，所以得到 3 + 6。'));
    return {label: innerY ? '内层也声明 y' : '内层只声明 x', steps};
  }

  window.lessonDemo({
    title: '离开内层以后，哪个值会留下？',
    intro: '切换两段代码，观察 y 的绑定。对照高亮行查看当前位置的名字映射、对象值和撤销日志。',
    cases: [trace(false), trace(true)]
  });
})();
