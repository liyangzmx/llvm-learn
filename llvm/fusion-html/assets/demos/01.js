(() => {
  'use strict';
  const number = n => n == null ? '—' : String(n).replace('-', '−');
  const text = (x, y, value, size = 19, color = 'ink', weight = 500, anchor = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" style="fill:var(--${color})">${value}</text>`;

  function scene(a, state, operation, focus, portrait = false) {
    const { i, value, sum, tests, reads, adds } = state;
    const half = portrait ? 38 : 65;
    const x0 = (portrait ? 195 : 340) - (a.length + 1) * half;
    const pointer = x0 + half + i * half * 2;
    const memory = a.map((v, k) => {
      const x = x0 + k * half * 2, active = k === i;
      const color = active ? 'accent' : k < i ? 'teal' : 'ink';
      return `<g>
        <rect x="${x + 3}" y="52" width="${half * 2 - 6}" height="102" rx="8" fill="var(--${active ? 'tint' : 'paper'})" stroke="var(--${active ? 'accent' : 'rule'})" stroke-width="${active ? 3 : 1.5}"/>
        ${text(x + half, 74, 'a[' + k + ']', 18, color)}
        ${text(x + half, 113, number(v), 30, color, 700)}
        ${text(x + half, 142, 4096 + 4 * k, 18, 'muted')}
      </g>`;
    }).join('');
    const last = x0 + half * (2 * a.length + 1);
    const registers = [['I', '下标', i], ['V', '最近读数', value], ['S', '累计值', sum]]
      .map(([name, description, v], index) => {
        const x = 16 + index * 219, active = name === focus;
        if (portrait) {
          const center = 69 + index * 126;
          return `<rect x="${center - 59}" y="231" width="118" height="94" rx="8" fill="var(--${active ? 'tint' : 'panel'})" stroke="var(--${active ? 'accent' : 'rule'})" stroke-width="${active ? 2 : 1}"/>
            ${text(center, 259, name + ' · ' + description, 17, active ? 'accent' : 'ink', 600)}
            ${text(center, 306, number(v), 33, active ? 'accent' : 'ink', 700)}`;
        }
        return `<rect x="${x}" y="200" width="210" height="76" rx="8" fill="var(--${active ? 'tint' : 'panel'})" stroke="var(--${active ? 'accent' : 'rule'})" stroke-width="${active ? 2 : 1}"/>
          ${text(x + 15, 232, name, 24, active ? 'accent' : 'ink', 700, 'start')}
          ${text(x + 15, 258, description, 17, 'muted', 500, 'start')}
          ${text(x + 189, 250, number(v), 34, active ? 'accent' : 'ink', 700, 'end')}`;
      }).join('');
    const aria = `${operation}。下标 ${i}，最近读数 ${number(value)}，累计值 ${sum}。已检查 ${tests} 次，读取 ${reads} 次，累加 ${adds} 次。`;
    if (portrait) {
      return `<svg viewBox="0 0 390 382" role="img" aria-label="${aria}">
        ${text(195, 28, operation, 22, 'ink', 650)}
        ${text(195, 58, 'A = ' + (a.length ? '4096' : 'NULL') + '　N = ' + a.length, 18, 'muted')}
        <g transform="translate(0 25)">
          ${memory}
          <rect x="${last - 35}" y="52" width="70" height="102" rx="8" fill="var(--panel)" stroke="var(--${i === a.length ? 'accent' : 'rule'})" stroke-width="2" stroke-dasharray="6 5"/>
          ${text(last, 94, 'I = N', 18, 'ink', 650)}
          ${text(last, 121, '停止读取', 15, 'muted')}
          <path d="M${pointer} 158 l-9 12 h18 Z" fill="var(--accent)"/>
          ${text(pointer, 190, 'I = ' + i, 18, 'accent', 700)}
        </g>
        ${registers}
        ${text(69, 360, '检查 ' + tests + ' 次', 18, 'ink', 600)}
        ${text(195, 360, '读取 ' + reads + ' 次', 18, 'ink', 600)}
        ${text(321, 360, '累加 ' + adds + ' 次', 18, 'ink', 600)}
      </svg>`;
    }
    return `<svg viewBox="0 0 680 332" role="img" aria-label="${aria}">
      ${text(18, 31, operation, 21, 'ink', 650, 'start')}
      ${text(662, 31, 'A = ' + (a.length ? '4096' : 'NULL') + '　N = ' + a.length, 19, 'muted', 500, 'end')}
      ${memory}
      <rect x="${last - 58}" y="52" width="116" height="102" rx="8" fill="var(--panel)" stroke="var(--${i === a.length ? 'accent' : 'rule'})" stroke-width="2" stroke-dasharray="6 5"/>
      ${text(last, 95, 'I = N', 20, 'ink', 650)}
      ${text(last, 124, '停止读取', 18, 'muted')}
      <path d="M${pointer} 158 l-9 12 h18 Z" fill="var(--accent)"/>
      ${text(pointer, 190, 'I = ' + i, 18, 'accent', 700)}
      ${registers}
      ${text(121, 313, '检查 ' + tests + ' 次', 20, 'ink', 600)}
      ${text(340, 313, '读取 ' + reads + ' 次', 20, 'ink', 600)}
      ${text(559, 313, '累加 ' + adds + ' 次', 20, 'ink', 600)}
    </svg>`;
  }

  function run(label, a) {
    const s = { i: 0, value: null, sum: 0, tests: 0, reads: 0, adds: 0 };
    const steps = [];
    function record(title, note, operation, focus) {
      steps.push({ title, note, html: scene(a, s, operation, focus), portrait: scene(a, s, operation, focus, true) });
    }
    record('初始化下标和累计值', a.length
      ? '每格最下方是起始字节地址。先看 I 指向哪里，第一次比较通过后才会读取。'
      : '调用 sumPositive(NULL, 0)。虚线框只表示停止条件，没有对应的数组元素。',
      'I ← 0，S ← 0', 'S');
    // The final comparison is an event too. No address is formed on its exit path.
    while (true) {
      const i = s.i;
      s.tests++;
      if (i >= a.length) {
        record('第 ' + s.tests + ' 次检查，转到 done',
          'I 已等于 N。指针标记停在边界，不计算元素地址，也不更新 V。',
          'test　' + i + ' ≥ ' + a.length + '，退出', 'I');
        break;
      }
      record('第 ' + s.tests + ' 次检查，进入循环',
        '前 ' + i + ' 项中正数的和为 ' + s.sum + '。本轮尚未读取 a[' + i + ']。',
        'test　' + i + ' ＜ ' + a.length + '，继续', 'I');
      s.value = a[i];
      s.reads++;
      const value = number(s.value), address = 4096 + 4 * i;
      record('把 a[' + i + '] 读到 V',
        '每个 int 占 4 字节。从地址 ' + address + ' 读出 ' + value + '，此时 S 仍为 ' + s.sum + '。',
        '4096 + 4 × ' + i + ' = ' + address, 'V');
      if (s.value > 0) {
        record('正数通过判断', 'V 大于零，下一条指令将执行加法。',
          'V = ' + value + ' ＞ 0', 'V');
        const previous = s.sum;
        s.sum += s.value;
        s.adds++;
        record('写回累计值 ' + s.sum, 'S 已包含第 ' + (i + 1) + ' 项的贡献。此时下标尚未前进。',
          'S ← ' + previous + ' + ' + value + ' = ' + s.sum, 'S');
      } else {
        record('跳到 next，略过加法', (s.value === 0 ? '零也满足 V ≤ 0' : '读到一个负数') +
          '，S 保持为 ' + s.sum + '。本轮读取一次，加法零次。', 'V = ' + value + ' ≤ 0', 'V');
      }
      s.i++;
      record('下标前进一格', '回到 test。前 ' + s.i + ' 项已处理完，V 仍保存上一次的读数。',
        'next　I ← ' + i + ' + 1 = ' + s.i, 'I');
    }
    record('返回 ' + s.sum, '共检查 ' + s.tests + ' 次，读取 ' + s.reads + ' 次，累加 ' +
      s.adds + ' 次。多出来的一次检查保证在边界处停下。', 'done　返回 S = ' + s.sum, 'S');
    return { label, steps };
  }

  window.lessonDemo({
    title: '纸上机器怎样算出正数之和',
    intro: '向前走一步，观察下标 I、读数 V 和累计值 S。换成空输入，再比较检查和读取的次数。',
    cases: [run('正文 · 3，−2，0，5', [3, -2, 0, 5]), run('练习 · −1，4，3', [-1, 4, 3]), run('空输入 · n = 0', [])]
  });
})();
