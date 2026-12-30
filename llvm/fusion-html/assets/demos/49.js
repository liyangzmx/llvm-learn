(() => {
  'use strict';
  const text = (x, y, value, size = 19, color = 'ink', weight = 500, anchor = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" style="fill:var(--${color})">${value}</text>`;
  const box = (x, y, w, h, selected) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="var(--${selected ? 'tint' : 'paper'})" stroke="var(--${selected ? 'accent' : 'rule'})" stroke-width="${selected ? 2.5 : 1.5}"/>`;
  const hex = address => '0x' + address.toString(16).padStart(4, '0');
  const signed = value => String(value).replace('-', '−');

  function run(label, main, fixedTarget) {
    const end = main + 36;
    const aligned = Math.ceil(end / 16) * 16;
    // The backward-call exercise specifies only the two addresses. It does not
    // prescribe a layout for the rest of sum.o before main.o.
    const target = fixedTarget ?? aligned;
    const p = main + 0x0c, next = p + 4, addend = -4;
    const d = target + addend - p;
    if (d < -(2 ** 31) || d >= 2 ** 31) throw new RangeError('位移超出 32 位有符号范围');
    const bytes = Array.from({ length: 4 }, (_, i) => (d >>> (8 * i)) & 255);
    const encoded = bytes.map(b => b.toString(16).padStart(2, '0'));
    // Bitwise OR yields a signed 32-bit value, including for e0 ff ff ff.
    const decoded = bytes.reduce((n, b, i) => n | (b << (8 * i)), 0);
    const jump = hex(next) + (decoded < 0 ? ' − ' : ' + ') + Math.abs(decoded) + ' = ' + hex(next + decoded);
    const steps = [];

    function record(title, note, formula) {
      const stage = steps.length, layout = stage >= 2, located = stage >= 3, written = stage >= 5;
      const binding = box(16, 10, 268, 72, stage === 0) + box(396, 10, 268, 72, stage === 1) +
        text(150, 37, 'main.o · 外部引用', 18, 'muted') + text(150, 66, 'sumPositive', 22, 'ink', 650) +
        text(530, 37, 'sum.o · 全局定义', 18, 'muted') + text(530, 66, 'sumPositive', 22, 'ink', 650) +
        (stage === 0 ? text(340, 55, '?', 27, 'accent', 700) :
          `<path d="M295 47H384m-11 -8l11 8-11 8" stroke="var(--teal)" stroke-width="3" fill="none"/>`);
      const addressLine = text(16, 117, layout ? 'main.o 起点 ' + hex(main) : 'main.o · .text + 0x0c', 20, 'ink', 600, 'start') +
        text(664, 117, layout ? '目标 S = ' + hex(target) : 'sum.o · .text + 0', 20, layout ? 'teal' : 'ink', 650, 'end');
      const instruction = text(81, 156, located ? hex(p - 1) : '起点', 18, 'muted') +
        text(303, 156, located ? 'P = ' + hex(p) : 'P 待定位', 19, located ? 'accent' : 'muted', 650) +
        text(568, 156, located ? 'P + 4 = ' + hex(next) : 'P + 4', 19, located ? 'teal' : 'muted', 650) +
        box(16, 168, 130, 54, false) + text(81, 203, '调用', 22, 'ink', 650) +
        encoded.map((v, i) => {
          const x = 152 + i * 76;
          return box(x, 168, 72, 54, stage === 3 || stage === 5) +
            text(x + 36, 204, written ? v : '??', 25, written ? 'accent' : 'muted', 700);
        }).join('') +
        box(472, 168, 192, 54, stage === 6) + text(568, 203, '下一条指令', 20, 'ink', 650) +
        text(81, 250, '1 字节操作码', 17, 'muted') + text(303, 250, '4 字节位移 · 低字节在左', 17, 'muted') +
        text(568, 250, '计算跳转的基准', 17, 'muted');
      const aria = title + '。' + formula + (written ? '。小端字节 ' + encoded.join(' ') : '');
      // In portrait, lay out successive instruction addresses from top to bottom.
      const field = encoded.map((v, i) => {
        const x = 10 + i * 94;
        return box(x, 205, 88, 52, stage === 3 || stage === 5) +
          text(x + 44, 239, written ? v : '??', 24, written ? 'accent' : 'muted', 700) +
          text(x + 44, 281, i ? 'P + ' + i : 'P', 16, 'muted', 600);
      }).join('');
      const portrait = `<svg viewBox="0 0 390 414" role="img" aria-label="${aria}">
        ${box(10, 8, 162, 95, stage === 0)}${box(218, 8, 162, 95, stage === 1)}
        ${text(91, 32, 'main.o · 外部引用', 16, 'muted')}
        ${text(299, 32, 'sum.o · 全局定义', 16, 'muted')}
        ${text(91, 61, 'sumPositive', 20, 'ink', 650)}
        ${text(299, 61, 'sumPositive', 20, 'ink', 650)}
        ${text(91, 88, layout ? '起点 ' + hex(main) : '.text + 0x0c', 17, 'ink', 600)}
        ${text(299, 88, layout ? 'S = ' + hex(target) : '.text + 0', 17, layout ? 'teal' : 'ink', 600)}
        ${stage === 0 ? text(195, 65, '?', 26, 'accent', 700)
          : '<path d="M178 55H212m-9 -7l9 7-9 7" fill="none" stroke="var(--teal)" stroke-width="3"/>'}
        ${box(10, 118, 370, 42, false)}
        ${text(22, 146, '调用操作码 · 1 字节', 17, 'ink', 600, 'start')}
        ${text(368, 146, located ? hex(p - 1) : '起点', 18, 'muted', 600, 'end')}
        ${text(11, 190, '4 字节位移 · 低字节在左', 16, 'muted', 600, 'start')}
        ${text(379, 190, located ? 'P = ' + hex(p) : 'P 待定位', 18, located ? 'accent' : 'muted', 650, 'end')}
        ${field}
        ${box(10, 297, 370, 44, stage === 6)}
        ${text(22, 325, '下一条 · 跳转基准', 17, 'ink', 600, 'start')}
        ${text(368, 325, located ? 'P + 4 = ' + hex(next) : 'P + 4', 18, located ? 'teal' : 'muted', 650, 'end')}
        <rect x="10" y="356" width="370" height="48" rx="7" fill="var(--panel)"/>
        ${text(195, 387, formula, 19, stage === 6 ? 'teal' : 'ink', 650)}
      </svg>`;
      steps.push({ title, note, portrait, html:
        `<svg viewBox="0 0 680 340" role="img" aria-label="${aria}">
          ${binding}${addressLine}${instruction}
          <rect x="16" y="269" width="648" height="58" rx="8" fill="var(--panel)"/>
          ${text(340, 306, formula, 22, stage === 6 ? 'teal' : 'ink', 650)}
        </svg>` });
    }

    record('读取重定位记录', 'main.o 要在本节偏移 0x0c 处填一个四字节位移。问号表示字段尚未修正，不代表实际字节。',
      '引用 sumPositive　·　加数 A = −4');
    record('解析同名的全局符号', 'sum.o 给出了所需定义。节内值 0 表示该函数就在这段代码的开头。',
      'S = sum.o 的代码起点 + 0');
    record('确定目标地址 ' + hex(target), fixedTarget != null
      ? '沿用练习指定的后向目标，只改变 S。这里不推断 sum.o 其余部分的布局。'
      : 'main.o 占 36 字节，结束后的第一个空位是 ' + hex(end) + '。再填 ' + (aligned - end) +
        ' 字节，使 sum.o 对齐到 16 字节。', fixedTarget != null
      ? '练习指定 S = ' + hex(target)
      : hex(main) + ' + 36 + ' + (aligned - end) + ' = ' + hex(target));
    record('区分字段起点与下一条指令', '节内偏移 0x0c 加上 main.o 的起点得到 P。机器从字段末端开始算跳转，因此加数是 −4。',
      'P = ' + hex(main) + ' + 0x0c = ' + hex(p));
    record('计算有符号位移 ' + signed(d), 'D = S + A − P。把 −4 和 −P 合在一起，正好减去下一条指令的地址。结果以字节为单位。',
      'D = ' + hex(target) + ' − ' + hex(next) + ' = ' + signed(d));
    record('写入 ' + encoded.join(' '), '位移落在 32 位有符号范围内。' +
      (d < 0 ? '负位移按补码表示，最低字节先写入。' : '把位移的最低字节写在 P，依次向高地址写入。'),
      'D 的 32 位编码　0x' + (d >>> 0).toString(16).padStart(8, '0'));
    record('从写入的四个字节验算', '读回带符号位移 ' + signed(decoded) + '，从下一条的地址出发，落点就是 sumPositive。' +
      (main !== 0x1000 ? '两端同移 0x8000，位移保持不变。' : ''), jump);
    return { label, steps };
  }

  window.lessonDemo({
    title: '链接器怎样填好一次调用',
    intro: '先定位位移字段，再看写入的四个字节。比较目标在高地址、低地址和两端一起移动时的结果。',
    cases: [run('正文 · 正位移', 0x1000), run('练习 · 负位移', 0x1000, 0x0ff0), run('整体加 0x8000', 0x9000)]
  });
})();
