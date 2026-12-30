(() => {
  'use strict';
  const text = (x, y, value, size = 19, color = 'ink', weight = 500, anchor = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" style="fill:var(--${color})">${value}</text>`;

  function stack(live, frames, a0, returning, portrait = false) {
    const sp = 4096 - 16 * frames.length;
    const first = portrait ? 133 : 97, stride = portrait ? 59 : 47;
    const top = first + frames.length * stride;
    const activities = live.map((n, k) => {
      const current = k === live.length - 1, x = 95 + k * 67;
      return `${k ? text(x - 34, 35, '→', 18, 'muted') : ''}
        <rect x="${x - 21}" y="9" width="42" height="38" rx="9" fill="var(--${current ? 'tint' : 'paper'})" stroke="var(--${current ? 'accent' : 'rule'})" stroke-width="2"/>
        ${text(x, 36, n, 23, current ? 'accent' : 'ink', 700)}`;
    }).join('');
    // Addresses decrease down the drawing. Padding stays between n and the saved RA.
    const storage = Array.from({ length: 4 }, (_, k) => {
      const frame = frames[k], y = first + stride * k;
      const active = k === frames.length - 1;
      if (portrait) {
        if (!frame) return `<rect x="99" y="${y}" width="282" height="59" fill="var(--panel)" stroke="var(--rule)" stroke-dasharray="6 5"/>`;
        return `<rect x="99" y="${y}" width="282" height="59" fill="var(--${active ? 'tint' : 'paper'})" stroke="var(--rule)"/>
          <path d="M220 ${y}v59 M294 ${y}v59" stroke="var(--rule)" stroke-width="2"/>
          ${text(159, y + 23, frame.ra, 16)}
          ${text(159, y + 47, frame.base + 8, 17, 'muted', 600)}
          ${text(257, y + 36, '—', 17, 'muted')}
          ${text(338, y + 37, 'n = ' + frame.n, 20, active ? 'accent' : 'ink', 700)}`;
      }
      if (!frame) return `<rect x="159" y="${y}" width="502" height="47" fill="var(--panel)" stroke="var(--rule)" stroke-dasharray="6 5"/>`;
      return `<rect x="159" y="${y}" width="502" height="47" fill="var(--${active ? 'tint' : 'paper'})" stroke="var(--rule)"/>
        <path d="M410 ${y}v47 M536 ${y}v47" stroke="var(--rule)" stroke-width="2"/>
        ${text(285, y + 31, frame.ra + ' · ' + (frame.base + 8), 19)}
        ${text(473, y + 31, '—', 19, 'muted')}
        ${text(599, y + 32, 'n = ' + frame.n, 22, active ? 'accent' : 'ink', 700)}`;
    }).join('');
    const axis = Array.from({ length: 5 }, (_, k) => {
      const y = first + k * stride, current = k === frames.length;
      return text(portrait ? 91 : 141, y + 7, 4096 - 16 * k, portrait ? 17 : 20, current ? 'accent' : 'muted', current ? 700 : 500, 'end');
    }).join('');
    const state = !live.length ? '已返回外部' : live[live.length - 1] === 0
      ? '基例不建帧' : returning ? '取回保存的 n' : '等待建帧';
    const aria = `存活参数依次为 ${live.join('、') || '无'}。栈帧 ${frames.length} 个，SP 为 ${sp}。A0 中的${returning ? '结果' : '参数'}为 ${a0}。`;
    if (portrait) {
      return `<svg viewBox="0 0 390 424" role="img" aria-label="${aria}">
        ${text(15, 35, '活动', 18, 'muted', 600, 'start')}
        ${activities || text(95, 35, '无', 20)}
        ${text(12, 81, (returning ? '结果' : '参数') + '　A0 = ' + a0, 20, 'teal', 700, 'start')}
        ${text(381, 81, state, 18, 'teal', 650, 'end')}
        ${text(49, 113, '地址 ↓', 16, 'muted')}
        ${text(159, 113, 'RA · 槽地址', 16, 'muted')}
        ${text(257, 113, '空 4 B', 16, 'muted')}
        ${text(338, 113, '保存 n', 16, 'muted')}
        ${storage}${axis}
        <path d="M99 ${top}H381" stroke="var(--accent)" stroke-width="3"/>
        ${text(6, top + 7, 'SP', 17, 'accent', 700, 'start')}
        <path d="M30 ${top}h13m-6 -6l6 6-6 6" stroke="var(--accent)" stroke-width="2.5" fill="none"/>
        ${text(195, 407, live.length + ' 次活动　' + frames.length + ' 个栈帧　' + (4096 - sp) + ' 字节', 19, 'ink', 600)}
      </svg>`;
    }
    return `<svg viewBox="0 0 680 352" role="img" aria-label="${aria}">
      ${text(15, 35, '活动', 19, 'muted', 600, 'start')}
      ${activities || text(95, 35, '无', 20)}
      ${text(663, 36, (returning ? '结果' : '参数') + '　A0 = ' + a0, 22, 'teal', 700, 'end')}
      ${text(81, 78, '字节地址 ↓', 17, 'muted')}
      ${text(285, 78, '返回位置 RA · 槽地址', 18, 'muted')}
      ${text(473, 78, '留空 4 B', 17, 'muted')}
      ${text(599, 78, '保存的 n', 18, 'muted')}
      ${storage}${axis}
      <path d="M159 ${top} H661" stroke="var(--accent)" stroke-width="3"/>
      ${text(14, top + 7, 'SP', 20, 'accent', 700, 'start')}
      <path d="M50 ${top}h24m-8 -7l8 7-8 7" stroke="var(--accent)" stroke-width="3" fill="none"/>
      ${text(16, 332, live.length + ' 次活动　' + frames.length + ' 个栈帧　' + (4096 - sp) + ' 字节', 20, 'ink', 600, 'start')}
      ${text(663, 332, state, 20, 'teal', 650, 'end')}
    </svg>`;
  }

  function run(n) {
    const steps = [], live = [n], frames = [];
    let a0 = n, returning = false;
    function record(title, note) {
      steps.push({ title, note, html: stack(live, frames, a0, returning), portrait: stack(live, frames, a0, returning, true) });
    }
    record('进入 triangular(' + n + ')', n
      ? '入口 SP 为 4096。上方最后一格是当前活动。下方虚线区尚未分配，地址向下减小。'
      : '入口 A0 为 0。当前活动直接返回，无需保存 n 和返回位置。');
    while (a0 > 0) {
      const saved = a0, base = 4096 - (frames.length + 1) * 16;
      frames.push({ n: saved, base, ra: frames.length ? '递归调用后' : '外部调用者' });
      a0--;
      live.push(a0);
      record('保存 ' + saved + '，调用 triangular(' + a0 + ')',
        'SP 减到 ' + base + '。在 ' + base + ' 保存 n，在 ' + (base + 8) + ' 保存返回位置。' +
        (a0 ? 'A0 改作下一层的参数。' : '零这一层有活动，无需再建帧。'));
    }
    // The zero case has an activation but no frame. A0 changes role on return.
    live.pop();
    returning = true;
    record('基例返回 0', n
      ? '参数 0 对应的活动已结束。A0 现在保存结果 0，SP 不动，最内侧的栈帧仍属于 n = 1。'
      : '没有任何加法，SP 始终为 4096。结果经 A0 交给外部调用者。');
    while (frames.length) {
      const saved = frames.pop(), rest = a0;
      live.pop();
      a0 = saved.n + rest;
      record(saved.n + ' + ' + rest + ' = ' + a0 + (frames.length ? '，返回上一层' : '，返回外部'),
        '从 ' + saved.base + ' 取回 n，从 ' + (saved.base + 8) + ' 取回 RA。完成加法，SP 恢复到 ' +
        (saved.base + 16) + '，A0 带回 ' + a0 + '。');
    }
    return { label: 'n = ' + n, steps };
  }

  window.lessonDemo({
    title: '递归到零，为什么少一个栈帧',
    intro: '沿调用链走到 n = 0，比较活动数和栈帧数。再退回外层，看 A0 何时从参数变成结果。',
    cases: [run(3), run(4), run(0)]
  });
})();
