(() => {
  'use strict';

  // Keep the two tables independent. A step in the NFA reads only the old set.
  const nfa = [
    {a: [0, 1], b: [0]},
    {a: [], b: [2]},
    {a: [], b: [3]},
    {a: [], b: []}
  ];
  const dfa = {
    A: {a: 'B', b: 'A'}, B: {a: 'B', b: 'C'},
    C: {a: 'B', b: 'D'}, D: {a: 'B', b: 'A'}
  };
  const show = set => set.length ? '{' + set.join(', ') + '}' : '∅';
  const text = (x, y, value, size = 18, color = 'ink', bold = false) =>
    `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle"
      style="fill:var(--${color});font-weight:${bold ? 700 : 500}">${value}</text>`;

  // Each row specifies source, input, curve and the baseline of its label.
  const nEdges = [
    [0, 'ab', 'M151 102 C102 51 222 51 173 102', 95, 82],
    [0, 'a', 'M187 121 H288', 237, 111],
    [1, 'b', 'M337 121 H438', 387, 111],
    [2, 'b', 'M487 121 H588', 537, 111]
  ];
  const dEdges = [
    ['A', 'a', 'M187 257 H288', 237, 247],
    ['A', 'b', 'M151 238 C105 190 219 190 173 238', 204, 210],
    ['B', 'a', 'M301 238 C255 190 369 190 323 238', 353, 210],
    ['B', 'b', 'M337 257 H438', 387, 247],
    ['C', 'a', 'M451 278 Q387 326 324 278', 387, 322],
    ['C', 'b', 'M487 257 H588', 537, 247],
    ['D', 'a', 'M612 281 C612 359 312 359 312 281', 496, 331],
    ['D', 'b', 'M630 241 Q669 171 580 171 H177 C106 171 88 215 140 249', 460, 163]
  ];

  // Keep the same transition order, but make room above each row for its caption.
  const phoneN = [
    ['M39 181 C-5 130 105 130 61 181', 111, 154],
    ['M75 200 H126', 100, 190],
    ['M175 200 H226', 200, 190],
    ['M275 200 H326', 300, 190]
  ];
  const phoneD = [
    ['M75 351 H126', 100, 341],
    ['M39 332 C-2 287 102 287 61 332', 88, 309],
    ['M139 332 C98 287 202 287 161 332', 188, 309],
    ['M175 351 H226', 200, 341],
    ['M239 372 Q200 421 162 372', 200, 418],
    ['M275 351 H326', 300, 341],
    ['M350 375 C350 467 150 467 150 375', 272, 434],
    ['M368 335 Q406 282 325 282 H65 C18 282 -7 310 28 342', 245, 274]
  ];

  function draw(input, pos, oldSet, set, prev, state, portrait = false) {
    const ch = input[pos - 1];
    const decision = state === 'D' ? '接受' : '拒绝';
    const status = (pos === input.length ? '整串' : '此刻结束会') + decision;
    const prefix = input.slice(0, pos) || '空串';
    const id = 'a07-' + input + '-' + pos + (portrait ? '-p' : '');
    let svg = `<svg viewBox="0 0 ${portrait ? '400 458' : '680 354'}" role="img"
      aria-label="已读${prefix}，NFA 的可达集合为 ${show(set)}，DFA 在 ${state}，${status}。"><defs>`;
    for (const color of ['muted', 'accent']) {
      svg += `<marker id="${id}-${color}" viewBox="0 0 12 12" refX="11" refY="6"
        markerWidth="12" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto">
        <path d="M0 0 L12 6 L0 12Z" fill="var(--${color})"/></marker>`;
    }
    svg += '</defs>' + text(67, 33, `已读 ${pos} / ${input.length}`, 17, 'muted', true)
      + text(portrait ? 290 : 568, 33, status, 19, state === 'D' ? 'teal' : 'ink', true);
    const line = portrait ? 41 : 0;
    [...input].forEach((c, i) => {
      const x = (portrait ? 203.5 - input.length * 22.5 : 128) + i * 45;
      const last = i === pos - 1;
      const color = last ? 'accent' : i < pos ? 'teal' : 'muted';
      svg += `<rect x="${x}" y="${6 + line}" width="38" height="38" rx="6"
        fill="var(--${last ? 'tint' : i < pos ? 'panel' : 'paper'})"
        stroke="var(--${last ? 'accent' : 'rule'})" stroke-width="${last ? 2.5 : 1}"/>`
        + text(x + 19, 32 + line, c, 22, color, i < pos);
      if (i < pos) svg += `<path d="M${x + 5} ${49 + line}h28" stroke="var(--teal)" stroke-width="3"/>`;
    });
    if (portrait) {
      svg += text(58, 121, 'NFA', 19, 'muted', true) + text(328, 121, show(set), 20, 'accent', true)
        + text(58, 252, 'DFA', 19, 'muted', true) + text(328, 252, state, 21, 'accent', true);
    } else svg += text(53, 115, 'NFA', 19, 'muted', true) + text(53, 142, show(set), 20, 'accent', true)
      + text(53, 251, 'DFA', 19, 'muted', true) + text(53, 278, state, 21, 'accent', true);

    function edge([from, labels, ...wide], sources, narrow) {
      const [path, x, y] = portrait ? narrow : wide;
      const used = sources.includes(from) && labels.includes(ch);
      const color = used ? 'accent' : 'muted';
      svg += `<path d="${path}" fill="none" stroke="var(--${color})" stroke-width="${used ? 4 : 1.6}"
        marker-end="url(#${id}-${color})"/>`;
      if (labels.length === 1) svg += text(x, y, labels, 19, color, used);
      else {
        svg += text(x - 14, y, 'a', 19, ch === 'a' ? 'accent' : 'muted', ch === 'a')
          + text(x, y, ',', 17, 'muted') + text(x + 14, y, 'b', 19, ch === 'b' ? 'accent' : 'muted', ch === 'b');
      }
    }
    nEdges.forEach((e, i) => edge(e, oldSet, phoneN[i]));
    dEdges.forEach((e, i) => edge(e, [prev], phoneD[i]));
    function node(x, y, label, active, terminal) {
      const color = active ? 'accent' : 'muted';
      svg += `<circle cx="${x}" cy="${y}" r="22" fill="var(--${active ? 'tint' : 'paper'})"
        stroke="var(--${color})" stroke-width="${active ? 4 : 1.7}"/>`;
      if (terminal) svg += `<circle cx="${x}" cy="${y}" r="17" fill="none" stroke="var(--${color})" stroke-width="1.5"/>`;
      svg += text(x, y + 7, label, 20, active ? 'accent' : 'ink', active);
    }
    Object.keys(dfa).forEach((name, i) => {
      const x = portrait ? 50 + i * 100 : 162 + i * 150;
      node(x, portrait ? 200 : 121, i, set.includes(i), i === 3);
      node(x, portrait ? 351 : 257, name, state === name, name === 'D');
    });
    return svg + '</svg>';
  }

  function trace(input) {
    let set = [0], state = 'A';
    const steps = [{
      title: '还没读入字符，A 代表 {0}',
      note: '目标是让整个串以 abb 结尾。每次只读一个字符，上排合并所有能到达的状态，下排只查一格。',
      html: draw(input, 0, [], set, null, state),
      portrait: draw(input, 0, [], set, null, state, true)
    }];
    [...input].forEach((ch, i) => {
      const oldSet = set, prev = state;
      const parts = oldSet.map(s => nfa[s][ch]);
      set = [...new Set(parts.flat())];
      state = dfa[prev][ch];
      const union = parts.map(show).join(' ∪ ') + (parts.length > 1 ? ' = ' + show(set) : '');
      let why = ch === 'a' ? '0 既可留在原处，又能把这个 a 当成尾串开头。' : '0 的自环保留了从后面重新开始的机会。';
      if (prev === 'B' && ch === 'a') why = '旧的 1 没有 a 边，新的 1 来自 0。';
      if (prev === 'B' && ch === 'b') why = '1 沿 b 到 2，已对齐 ab，还差一个 b。';
      if (prev === 'C' && ch === 'a') why = '2 等的是 b。这次的 a 从 0 开始了新尝试。';
      if (state === 'D') why = i + 1 === input.length
        ? '输入结束，集合含有 3，D 接受整串。' : '若在这里停下就能接受，但还得读完剩余输入。';
      if (prev === 'D') why = '3 没有出边，只有 0 可以继续。' + (ch === 'b' ? '末尾 abbb 和目标错开了。' : '新的 a 又可以作为开头。');
      steps.push({
        title: `读第 ${i + 1} 个字符 ${ch}，${prev} → ${state}`,
        note: `${union}。${why}`,
        html: draw(input, i + 1, oldSet, set, prev, state),
        portrait: draw(input, i + 1, oldSet, set, prev, state, true)
      });
    });
    return {label: input, steps};
  }
  window.lessonDemo({
    title: '两台自动机同步读一个串',
    intro: '切换输入，沿粗箭头看本步走过的边。粗圈表示当前位置，双圈表示接受态。',
    custom:{prompt:'输入 1～7 个 a 或 b。两台机器都检查末尾是不是 abb。',initial:'abaabb',run:s=>{
      if(!/^[ab]{1,7}$/.test(s))throw Error('请用小写字母 a 和 b，长度为 1 至 7。')
      return trace(s)
    }},
    cases: ['aababb', 'abbb', 'abbabba', 'babb'].map(trace)
  });
})();
