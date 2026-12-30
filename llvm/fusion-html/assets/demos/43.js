(() => {
  'use strict';
  const ids = ['A', 'B', 'C', 'D', 'E'];
  const labels = ['x = load p', 'u = x+1', 'y = load q', 'v = y+2', 'z = u+v'];
  const pred = {A:[], B:['A'], C:[], D:['C'], E:['B','D']};
  const isLoad = v => v === 'A' || v === 'C';
  const list = values => values.join('、') || '无';

  function text(x, y, value, size = 17, color = 'ink', bold = false, anchor = 'middle') {
    return `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}"
      style="fill:var(--${color});font-weight:${bold ? 700 : 500}">${value}</text>`;
  }
  function rect(x, y, w, h, bg = 'paper', line = 'rule', radius = 9, stroke = 1.5) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}"
      fill="var(--${bg})" stroke="var(--${line})" stroke-width="${stroke}"/>`;
  }

  function timeline({clock, start, end, height, latency, ready, waiting, busy, launched}, portrait = false) {
    const center = n => portrait ? 114 + 30 * n : 217 + 46 * n;
    const half = portrait ? 12 : 18;
    const summary = ids.filter(v => v in start).map(v => `${v} 在 ${start[v]} 发射，${end[v]} 就绪`).join('。');
    let g = `<svg viewBox="0 0 ${portrait ? '406 454' : '680 350'}" role="img" aria-label="周期 ${clock}。${summary}。可发射 ${list(ready)}。等待数据 ${list(waiting)}。等待设备 ${list(busy)}。">`;
    if (portrait) {
      g += rect(4, 5, 398, 331)
        + rect(center(clock) - 14, 10, 28, 321, 'tint', 'tint', 5)
        + text(52, 33, '操作 / 周期', 16, 'muted', true);
    } else g += rect(6, 5, 668, 260)
      + rect(center(clock) - 21, 11, 42, 247, 'tint', 'tint', 6)
      + text(60, 33, '操作', 16, 'muted', true)
      + text(132, 33, '高度', 16, 'muted', true)
      + text(174, 33, '延迟', 16, 'muted', true);
    for (let t = 0; t <= 9; t++) {
      g += text(center(t), 33, t, 17, t === clock ? 'accent' : 'muted', true);
    }
    g += `<path d="M13 43 H${portrait ? 395 : 667}" stroke="var(--rule)"/>`;
    ids.forEach((v, row) => {
      const y = portrait ? 79 + 58 * row : 71 + 42 * row, current = launched === v;
      const tint = current ? 'accent' : end[v] <= clock ? 'teal' : 'ink';
      if (portrait) {
        g += text(15, y - 11, v, 17, tint, true)
          + text(61, y - 11, labels[row].replace(' = ', '='), 16, tint, current)
          + text(52, y + 12, `高 ${height[v]} · 延迟 ${latency[v]}`, 14, 'muted');
        if (row) g += `<path d="M10 ${y - 36} H396" stroke="var(--rule)"/>`;
      } else g += text(22, y, v, 17, tint, true)
        + text(72, y, labels[row], 16, tint, current)
        + text(132, y, height[v], 17, 'muted')
        + text(174, y, latency[v], 17, 'muted');
      if (!(v in start)) {
        if (ready.includes(v)) g += text(center(clock), y, '可', 16, 'teal', true);
        else if (waiting.includes(v)) g += text(center(clock), y, '等', 16, 'muted', true);
        else if (busy.includes(v)) g += text(center(clock), y, '忙', 16, 'muted', true);
        return;
      }
      const first = center(start[v]), last = center(end[v]);
      g += rect(first - half, y - 23, last - first + 2 * half, 32, 'panel', current ? 'accent' : 'rule', 6)
        + rect(first - half, y - 23, 2 * half, 32, 'accent', 'accent', 6)
        + text(first, y, '发', 16, 'paper', true);
      for (let t = start[v] + 1; t < end[v]; t++) {
        g += text(center(t), y, '·', 20, 'muted', true);
      }
      const done = end[v] <= clock;
      g += rect(last - half, y - 23, 2 * half, 32, done ? 'teal' : 'paper', 'teal', 6)
        + text(last, y, done ? '到' : '待', 16, done ? 'paper' : 'teal', true);
    });
    if (portrait) {
      g += text(203, 361, '「发」启动指令　「待」预计到达　「到」结果可用', 15, 'muted')
        + rect(5, 374, 396, 72, 'panel');
      [ready, waiting, busy].forEach((group, i) => {
        const x = 71 + i * 132;
        g += text(x, 400, ['就绪', '等数据', '等设备'][i], 16, 'muted')
          + text(x, 432, list(group), 19, i ? 'ink' : 'teal', true);
      });
      return g + '</svg>';
    }
    g += text(339, 289, '「发」启动指令　「待」预计到达　「到」结果可用', 16, 'muted')
      + rect(6, 302, 668, 41, 'panel')
      + text(112, 329, '就绪  ' + list(ready), 17, 'teal', true)
      + text(340, 329, '等数据  ' + list(waiting), 17, 'ink', true)
      + text(564, 329, '等设备  ' + list(busy), 17, 'ink', true);
    return g + '</svg>';
  }

  function schedule(label, {source = false, slowC = false, gap = 1} = {}) {
    const latency = {A:3, B:1, C:slowC ? 5 : 3, D:1, E:1};
    // Heights include the node's own latency. Reverse topological order makes
    // the successor heights available before each recurrence is evaluated.
    const height = {};
    for (const v of [...ids].reverse()) {
      const successors = ids.filter(w => pred[w].includes(v));
      height[v] = latency[v] + Math.max(0, ...successors.map(w => height[w]));
    }
    const start = {}, end = {}, steps = [];
    let canLoad = 0;
    for (let clock = 0;; clock++) {
      const remaining = ids.filter(v => !(v in start));
      const waiting = [], busy = [], ready = [];
      for (const v of remaining) {
        if (!pred[v].every(w => w in start)) continue;
        if (pred[v].some(w => end[w] > clock)) waiting.push(v);
        else if (isLoad(v) && clock < canLoad) busy.push(v);
        else ready.push(v);
      }
      // Keep input order for ties. A strict source order can forbid a ready instruction.
      const launched = source
        ? ready.find(v => v === remaining[0])
        : [...ready].sort((a, b) => height[b] - height[a] || ids.indexOf(a) - ids.indexOf(b))[0];
      const finished = clock === end.E;
      if (launched) {
        start[launched] = clock;
        end[launched] = clock + latency[launched];
        if (isLoad(launched)) canLoad = clock + gap;
      }
      const action = finished ? 'z 已就绪' : launched ? '发射 ' + launched : '空一拍';
      let note;
      if (finished) {
        note = source ? '按原序有四个空发射槽。把两次加载排近一些，就能在第一条等待期间启动第二条。'
          : slowC ? 'C、D、E 这条依赖链本身就要 5 + 1 + 1 = 7 个周期。这份安排已达到下界。'
          : gap > 1 ? '第二次加载最早从周期 2 开始，其后还需 3 + 1 + 1 个周期。周期 7 已是最早完成时间。'
          : '第二条加载最早从周期 1 开始，还要依次等待加载和两次加法。最早完成时间是 1 + 3 + 1 + 1 = 6。';
      } else if (launched) {
        const dest = labels[ids.indexOf(launched)][0];
        let why;
        if (source) why = '按原顺序轮到 ' + launched + '，数据也已就绪。';
        else if (ready.length > 1) why = height.A === height.C
          ? 'A、C 高度相同，按字母顺序先发 A。'
          : 'C 的高度为 7，大于 A 的 5，先发较慢的 C。';
        else if (launched === 'E') why = 'u 和 v 都到了，最后一次加法可以启动。';
        else if (isLoad(launched)) why = '加载单元已能接收新请求，无须等上一条加载的结果。';
        else why = '前驱 ' + pred[launched][0] + ' 的结果已经可读。';
        note = why + `${dest} 在周期 ${clock} + ${latency[launched]} = ${end[launched]} 开始时可用。`;
      } else if (busy.length) {
        note = `${list(busy)} 没有数据依赖，但加载单元每 ${gap} 个周期才接受一次请求。下一次发射机会在周期 ${canLoad}。`;
      } else if (source && ready.length) {
        note = `${list(ready)} 可以发射，但原顺序要求先发 ${remaining[0]}。后者的输入还没有到达。`;
      } else {
        const times = waiting.map(v => v + ' 要等到周期 ' + Math.max(...pred[v].map(w => end[w])));
        note = times.join('，') + '。当前没有其他可发射的指令。';
      }
      const state = {clock, start, end, height, latency, ready, waiting, busy, launched};
      steps.push({title: `周期 ${clock} · ${action}`, note,
        html: timeline(state), portrait: timeline(state, true)});
      if (finished) break;
    }
    return {label, steps};
  }

  window.lessonDemo({
    title: '把五条指令排进发射槽',
    intro: '机器每周期至多发射一条。先读当前列下方的周期初候选，再看调度器选择了哪一条。',
    cases: [schedule('列表调度'), schedule('严格原序', {source:true}),
      schedule('C 延迟 5', {slowC:true}), schedule('加载间隔 2', {gap:2})]
  });
})();
