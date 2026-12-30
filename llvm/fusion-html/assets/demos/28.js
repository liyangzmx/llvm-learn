(() => {
  'use strict';
  // x occupies the low bit and y the high bit. Every table entry is computed.
  const sets = ['∅', '{x}', '{y}', '{x, y}'];
  const rules = {
    infer: {
      label: '由 x 推出 y',
      hint: '每次给出 x，旧集合有 x 才给出 y。',
      apply: mask => 1 | ((mask & 1) << 1)
    },
    swap: {
      label: '交换 x 与 y',
      hint: '把 x 换成 y，把 y 换成 x。',
      apply: mask => ((mask & 1) << 1) | ((mask & 2) >> 1)
    }
  };
  function orbit(rule, start) {
    const trace = [start];
    const seen = new Set([start]);
    for (;;) {
      const next = rule.apply(trace[trace.length - 1]);
      trace.push(next);
      if (seen.has(next)) return trace;
      seen.add(next);
    }
  }

  function text(x, y, value, size = 17, color = 'ink', bold = false, anchor = 'middle') {
    return `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}"
      style="fill:var(--${color});font-weight:${bold ? 700 : 500}">${value}</text>`;
  }
  function rect(x, y, w, h, bg = 'paper', line = 'rule', radius = 9, stroke = 1.5) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}"
      fill="var(--${bg})" stroke="var(--${line})" stroke-width="${stroke}"/>`;
  }

  function diagram(rule, trace, index, portrait = false) {
    const marker = portrait ? 'd28v-head' : 'd28-head';
    const from = trace[Math.max(0, index - 1)], to = trace[index];
    const points = [[156, 220], [62, 145], [250, 145], [156, 70]];
    const caption = index ? `${sets[from]} → ${sets[to]}` : '从 ' + sets[from] + ' 开始';
    let g = `<svg viewBox="0 0 ${portrait ? '400 480' : '680 322'}" role="img" aria-label="${rule.label}。${caption}。灰线表示集合包含关系。">
      <defs><marker id="${marker}" viewBox="0 0 10 10" markerWidth="12" markerHeight="12"
        refX="9" refY="5" markerUnits="userSpaceOnUse" orient="auto">
        <path d="M0 0 L10 5 L0 10Z" fill="var(--accent)"/></marker></defs>
      ${portrait ? '<g transform="translate(44 0)">' : ''}<path d="M156 220 L62 145 L156 70 L250 145 Z" stroke="var(--rule)" stroke-width="3" fill="none"/>`;
    g += portrait ? text(156, 26, '向上读包含关系 · ' + rule.label, 18, 'ink', true)
      : text(156, 26, '向上读包含关系', 18, 'ink', true) + text(503, 26, rule.label, 18, 'ink', true);
    if (index) {
      const [x, y] = points[from], [u, v] = points[to];
      let path;
      if (from === to) {
        path = `M${x+46} ${y-10} c54 -30 54 50 3 21`;
      } else {
        // Stop at the edge of each node, including a horizontal jump between incomparable sets.
        const t = y === v ? 0.28 : 0.34;
        path = `M${x+(u-x)*t} ${y+(v-y)*t} L${u+(x-u)*t} ${v+(y-v)*t}`;
      }
      g += `<path d="${path}" stroke="var(--accent)" stroke-width="3.5"
        stroke-linecap="round" fill="none" marker-end="url(#${marker})"/>`;
    }
    points.forEach(([x,y], set) => {
      const output = index && set === to;
      const input = set === from;
      g += rect(x - 45, y - 21, 90, 42, output ? 'tint' : 'paper',
        output ? 'accent' : input ? 'teal' : 'rule', 12, input || output ? 2.5 : 1.5)
        + text(x, y + 7, sets[set], 20, output ? 'accent' : input ? 'teal' : 'ink', input || output);
    });
    if (portrait) g += '</g><g transform="translate(-303 210)">';
    g += rect(334, 44, 338, portrait ? 160 : 198)
      + text(404, 70, '输入 S', 17, 'teal', true)
      + text(594, 70, '输出 F(S)', 17, 'accent', true);
    sets.forEach((s, i) => {
      const y = portrait ? 100 + i * 30 : 106 + i * 39;
      if (i === from) g += rect(340, y - (portrait ? 20 : 25), 326, portrait ? 28 : 33, index ? 'tint' : 'panel', 'rule', 6, 0);
      g += text(404, y, s, 18, i === from ? 'teal' : 'ink', i === from)
        + text(501, y, '→', 18, i === from && index ? 'accent' : 'muted')
        + text(594, y, sets[rule.apply(i)], 18, i === from && index ? 'accent' : 'ink', i === from);
    });
    const trailY = portrait ? 455 : 294;
    g += portrait
      ? '</g>' + rect(8, 425, 384, 47, 'panel') + text(40, trailY, '轨迹', 16, 'ink', true)
      : rect(8, 261, 664, 53, 'panel', 'rule') + text(65, trailY, '迭代轨迹', 17, 'ink', true);
    trace.slice(0, index + 1).forEach((item, i) => {
      const x = portrait ? 91 + i * 87 : 179 + i * 139;
      if (i) g += text(x - (portrait ? 43 : 69), trailY, '→', 19, 'muted');
      g += text(x, trailY, sets[item], portrait ? 17 : 19, i === index ? (index ? 'accent' : 'teal') : 'ink', i === index);
    });
    return g + '</svg>';
  }
  function makeCase(rule, start) {
    const trace = orbit(rule, start);
    return {
      label: rule.label + ' · ' + sets[start] + ' 起',
      steps: trace.map((out, k) => {
        const input = trace[k - 1];
        let title, note;
        if (k === 0) {
          title = '选取初值 ' + sets[start];
          note = rule.hint + ' 先查函数表，猜猜下一步走向哪个集合。左右两个单元素集合互不包含。';
        } else if (out === input) {
          title = '再算一次，集合不变';
          note = rule === rules.infer
            ? '输入和输出都是 {x, y}。对照函数表，其他三行的左右两项都不同，所以这个不动点唯一。'
            : '交换空集里的名字仍得空集。全集也不变，但从底出发已经找到了最小不动点。';
        } else if (out === start) {
          title = '回到了起点，还会继续往返';
          note = '两次交换还原了初值，但相邻两轮从未相等。交换保持包含关系，从这个非底元素出发却没有上升链。';
        } else if (rule === rules.swap) {
          title = '改了名字，元素个数不变';
          note = '交换把 {x} 送到 {y}。两个集合各有一个元素，却是不同的答案，不能在这里停下。';
        } else if (input === 2) {
          title = '失去 y，得到 x';
          note = '输入里没有 x，故这一轮推不出 y。单调性比较有包含关系的两个输入，允许单个输入失去元素。';
        } else if (input === 0) {
          title = '先得到有直接证据的 x';
          note = '这一轮只能用旧集合 ∅ 作判断。刚加入的 x 要等下一轮才能推出 y。';
        } else {
          title = '已有 x，这一轮可推出 y';
          note = '输出包含 x 和 y。到达顶元素后再算一次，检查两轮的集合是否相同。';
        }
        return {title: k ? `第 ${k} 轮 · ${title}` : title, note, html: diagram(rule, trace, k), portrait: diagram(rule, trace, k, true)};
      })
    };
  }
  window.lessonDemo({
    title: '同一张格图上的不同迭代',
    intro: '切换规则或初值。细线表示包含关系，箭头追踪函数实际送出的结果。',
    cases: [makeCase(rules.infer, 0), makeCase(rules.infer, 2), makeCase(rules.swap, 1), makeCase(rules.swap, 0)]
  });
})();
