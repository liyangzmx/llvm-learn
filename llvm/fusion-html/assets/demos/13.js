(() => {
  'use strict';

  // Table 13.3. The first four columns are ACTION, the last two are GOTO.
  const symbols = ['v', '-', '*', '$', 'E', 'T'];
  const table = [
    ['s3', '',   '',   '',     1,  2],
    ['',   's4', '',   '接受', '', ''],
    ['',   'r2', 's5', 'r2',  '', ''],
    ['',   'r4', 'r4', 'r4',  '', ''],
    ['s3', '',   '',   '',    '',  6],
    ['s7', '',   '',   '',    '', ''],
    ['',   'r1', 's5', 'r1',  '', ''],
    ['',   'r3', 'r3', 'r3',  '', '']
  ];
  const rules = [null, ['E', 'E-T'], ['E', 'T'], ['T', 'T*v'], ['T', 'v']];
  const items = [
    ["E′ → · E", 'E → · E - T', 'E → · T', 'T → · T * v', 'T → · v'],
    ["E′ → E ·", 'E → E · - T'],
    ['E → T ·', 'T → T · * v'],
    ['T → v ·'],
    ['E → E - · T', 'T → · T * v', 'T → · v'],
    ['T → T * · v'],
    ['E → E - T ·', 'T → T · * v'],
    ['T → T * v ·']
  ];
  const text = (x, y, value, size = 18, color = 'ink', bold = false, anchor = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}"
      style="fill:var(--${color});font-weight:${bold ? 700 : 500}">${value}</text>`;
  const box = (x, y, w, h, fill, line = fill, stroke = 1, r = 5) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"
      fill="var(--${fill})" stroke="var(--${line})" stroke-width="${stroke}"/>`;

  function draw(stack, rest, key, popCount, effect, portrait = false) {
    const top = stack[stack.length - 1], col = symbols.indexOf(key);
    const lookup = (col < 4 ? 'ACTION' : 'GOTO') + '(' + top + ', ' + key + ')';
    const result = table[top][col] || '错误';
    let svg = `<svg viewBox="0 0 ${portrait ? '400 480' : '680 360'}" role="img"
      aria-label="栈为 ${stack.join(' ')}，剩余输入 ${rest}，${lookup} 得到 ${result}。${effect}。">`;
    const origin = portrait ? 80 : 124, pitch = portrait ? 29 : 44;
    const size = portrait ? 24 : 34;
    svg += text(portrait ? 34 : 54, 35, '分析栈', portrait ? 16 : 18, 'muted', true)
      + text(portrait ? 34 : 54, 82, portrait ? '输入' : '余下输入', 18, 'muted', true);
    const start = stack.length - 2 * popCount;
    if (popCount) svg += box(origin + (start - .5) * pitch, 6, 2 * popCount * pitch, 44, 'tint', 'accent', 2, 7);
    stack.forEach((s, i) => {
      const x = origin + i * pitch;
      const active = i === stack.length - 1;
      if (i % 2 === 0) svg += box(x - size / 2, 11, size, 34, active ? 'accent' : 'panel', active ? 'accent' : 'rule', 1.4);
      svg += text(x, 35, s, 20, active ? 'paper' : i >= start ? 'accent' : 'ink', active || i % 2 === 1);
    });
    if (!portrait) svg += text(625, 35, popCount ? '待弹出' : '右端为顶', 16, popCount ? 'accent' : 'muted', true);
    [...rest].forEach((s, i) => {
      const x = origin + i * (portrait ? 30 : 35);
      if (!i) svg += box(x - 16, 57, 32, 34, 'tint', 'accent', 2);
      svg += text(x, 82, s, 21, i ? 'ink' : 'accent', !i);
    });
    const look = col < 4 ? '向前看 ' + rest[0] : '仍看 ' + rest[0] + '，沿 ' + key + ' 转移';
    svg += text(portrait ? 311 : 546, 81, look, portrait ? 16 : 17, 'muted');

    const rowY = i => 151 + 27 * i, colX = i => 91 + 52 * i;
    if (portrait) svg += '<g transform="translate(6 0)">';
    svg += box(9, 101, 370, 251, 'paper', 'rule', 1.5, 8)
      + box(11, 103, 366, 33, 'panel')
      + box(11, rowY(top) - 13, 366, 26, 'panel')
      + box(colX(col) - 24, rowY(top) - 12, 48, 24, 'tint', 'accent', 2)
      + text(36, 125, '状态', 16, 'muted', true);
    symbols.forEach((s, i) => {
      svg += text(colX(i), 126, s, 18, i === col ? 'accent' : i < 4 ? 'ink' : 'teal', true);
    });
    table.forEach((row, i) => {
      svg += text(36, rowY(i) + 6, i, 17, i === top ? 'accent' : 'muted', true);
      row.forEach((value, k) => {
        const selected = i === top && k === col;
        svg += text(colX(k), rowY(i) + 6, value || '—', 16,
          selected ? 'accent' : !value ? 'muted' : k < 4 ? 'ink' : 'teal', selected);
      });
    });
    svg += '<path d="M63 102v249 M273 102v249" stroke="var(--rule)" stroke-width="1.5"/>';
    if (portrait) {
      svg += '</g>' + text(103, 379, lookup + ' = ' + result, 16, 'accent', true)
        + text(295, 379, effect, 16, 'ink', true)
        + '<path d="M15 392h370" stroke="var(--rule)" stroke-width="1.5"/>';
      ['I' + top + ' 的项目', ...items[top]].forEach((label, i) => {
        svg += text(102 + i % 2 * 192, 415 + Math.floor(i / 2) * 26, label, 17, i ? 'ink' : 'muted', !i);
      });
      return svg + '</svg>';
    }
    svg += text(403, 128, lookup + ' = ' + result, 20, 'accent', true, 'start')
      + text(403, 161, effect, 18, 'ink', true, 'start')
      + '<path d="M403 180h259" stroke="var(--rule)" stroke-width="1.5"/>'
      + text(403, 209, 'I' + top + ' 的项目', 17, 'muted', true, 'start');
    items[top].forEach((item, i) => {
      svg += text(403, 236 + 27 * i, item, 18, 'ink', false, 'start');
    });
    return svg + '</svg>';
  }

  function trace(input) {
    // Interleave symbols and states exactly as in the book. Keep expression
    // values in a parallel stack so the final grouping follows the reductions.
    const stack = [0], values = [], steps = [];
    let rest = input + '$';
    const top = () => stack[stack.length - 1];
    function frame(key, title, note, effect, popCount = 0) {
      steps.push({title, note, html: draw(stack, rest, key, popCount, effect),
        portrait: draw(stack, rest, key, popCount, effect, true)});
    }
    for (;;) {
      const s = top(), look = rest[0];
      const action = table[s][symbols.indexOf(look)];
      if (!action) {
        const expected = symbols.slice(0, 4).filter((_, i) => table[s][i]).join('、');
        frame(look, '空格表示语法错误', `状态 ${s} 只允许 ${expected}，现在却看到 ${look}。输入停在出错处，不再移进。`,
          '这里需要 ' + expected);
        break;
      }
      if (action === '接受') {
        frame(look, '接受整个表达式', '栈中已识别出 E，状态 1 有完成项目 E′ → E ·，向前看又恰好是结束标记。',
          '结构  ' + values[0]);
        break;
      }
      if (action[0] === 's') {
        const next = Number(action.slice(1));
        const why = look === '*'
          ? `状态 ${s} 虽有完成的 E 项目，但 * 不在 FOLLOW(E) 里。移进 *，让乘法先完成。`
          : `消耗最左的 ${look}，把它和状态 ${next} 一起压栈。下一步看 ${rest[1]}。`;
        frame(look, action + '　移进 ' + look, why, `压入 ${look} 和状态 ${next}`);
        stack.push(look, next);
        values.push(look);
        rest = rest.slice(1);
        continue;
      }
      const [left, right] = rules[Number(action.slice(1))];
      const count = right.length;
      const rule = left + ' → ' + [...right].join(' ');
      let why = `右部有 ${count} 个符号，先弹出框中的 ${count} 对符号和状态。输入仍停在 ${look}。`;
      if (s === 3 && look === '*') why = '这里完成的是 T。乘号在 FOLLOW(T) 中，先弹出 v 和 3，乘号留在输入里。';
      if (s === 6 && look === '-') why = '减号在 FOLLOW(E) 中。先把左边的减法归约成 E，再处理下一个减号。';
      frame(look, action + '　按 ' + rule + ' 归约', why, `弹出 ${count} 对，保留输入`, count);
      stack.splice(-2 * count);
      const children = values.splice(-count);
      const value = count === 1 ? children[0] : '(' + children.join(' ') + ')';
      const base = top(), next = table[base][symbols.indexOf(left)];
      frame(left, `从状态 ${base} 查 GOTO`,
        `弹栈后露出 ${base}。从这里沿左部 ${left} 到 ${next}，压入 ${left} 和 ${next}。向前看仍是 ${look}。`,
        left + ' 代表 ' + value);
      stack.push(left, next);
      values.push(value);
    }
    return {label: input, steps};
  }
  window.lessonDemo({
    title: '跟着 LR 分析栈查表',
    intro: '先看栈顶和余下输入的首项。归约分两步，弹出框中的符号和状态，再用新栈顶查 GOTO。',
    cases: ['v-v*v', 'v*v-v', 'v-v-v', 'v-*v'].map(trace)
  });
})();
