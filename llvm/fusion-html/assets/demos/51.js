(() => {
  'use strict';
  const size = { A: 24, B: 16, C: 16, D: 8 };
  const text = (x, y, value, font = 19, color = 'ink', weight = 500, anchor = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${font}" font-weight="${weight}" style="fill:var(--${color})">${value}</text>`;
  function box(x, y, width, caption, filled, current) {
    return `<rect x="${x}" y="${y}" width="${width}" height="48" rx="8" fill="var(--${current ? 'tint' : filled ? 'paper' : 'panel'})" stroke="var(--${current ? 'accent' : filled ? 'teal' : 'rule'})" stroke-width="${current ? 2.5 : 1.5}"/>` +
      text(x + width / 2, y + 31, caption, 19, current ? 'accent' : filled ? 'ink' : 'muted', 650);
  }
  function pointer(x, y, endX, endY, updated) {
    const mid = (x + endX) / 2;
    return `<path d="M${x} ${y}H${mid - 15}L${mid + 15} ${endY}H${endX - 4}" stroke="var(--${updated ? 'teal' : 'muted'})" stroke-width="2.5" ${updated ? '' : 'stroke-dasharray="5 4"'} fill="none"/>
      <path d="M${endX} ${endY}l-10 -6v12z" fill="var(--${updated ? 'teal' : 'muted'})"/>`;
  }

  function run(label, base, children) {
    const fields = { A: children, B: ['D'], C: ['D'], D: [] };
    const forwarding = new Map(), copies = new Map(), steps = [];
    let scan = 0, free = 0;
    // Copying leaves pointer fields aimed at the old space until the copy is scanned.
    function forward(name) {
      if (!forwarding.has(name)) {
        forwarding.set(name, base + free);
        copies.set(free, { name, refs: fields[name].map(target => ({ target, address: null })) });
        free += size[name];
      }
      return forwarding.get(name);
    }
    // The portrait graph puts the old and new D below the two pointer fields.
    // Keep the first scanned child on the left so the two routes never cross.
    function down(x, y, endX, endY, updated) {
      const color = updated ? 'teal' : 'muted';
      return `<path d="M${x} ${y}V${y + 7}L${endX} ${endY - 15}V${endY - 6}" fill="none" stroke="var(--${color})" stroke-width="2.5" ${updated ? '' : 'stroke-dasharray="5 4"'}/>
        <path d="M${endX} ${endY}l-6 -10h12z" fill="var(--${color})"/>`;
    }
    function record(title, note, current) {
      const nameAt = name => forwarding.has(name) ? name + ' · ' + forwarding.get(name) : '旧 ' + name;
      const d = forwarding.get('D');
      const root = 'r → ' + nameAt('A');
      let diagram = text(20, 27, '新区起点 ' + base, 19, 'ink', 600, 'start') +
        text(660, 27, '虚线指向旧区　实线指向新区', 17, 'muted', 550, 'end') +
        box(20, 87, 140, root, forwarding.has('A'), current === 'root' || current === 'A');
      let compact = text(10, 25, '新区起点 ' + base, 17, 'ink', 650, 'start') +
        text(380, 25, '虚线指旧区　实线指新区', 15, 'muted', 550, 'end') +
        box(112, 39, 166, root, forwarding.has('A'), current === 'root' || current === 'A');
      children.forEach((child, k) => {
        const y = 42 + k * 90;
        const copy = forwarding.has(child) ? copies.get(forwarding.get(child) - base) : null;
        const updated = copy && copy.refs[0].address != null;
        const cx = 94 + 202 * k;
        compact += down(168 + 54 * k, 87, cx, 129, forwarding.has(child)) +
          box(cx - 82, 129, 164, nameAt(child), forwarding.has(child), current === child) +
          down(cx, 177, (updated ? 72 : 274) + 44 * k, 224, updated);
        diagram += pointer(160, 101 + k * 20, 236, y + 24, forwarding.has(child)) +
          box(236, y, 132, nameAt(child), forwarding.has(child), current === child) +
          pointer(368, y + 24, 475, updated ? 66 + k * 10 : 146 + k * 10, updated);
      });
      diagram += box(475, 42, 185, d == null ? '尚无 D 副本' : '新 D · ' + d, d != null, current === 'D') +
        box(475, 132, 185, d == null ? '旧 D' : '旧 D 转发至 ' + d, false, false);
      compact += box(12, 224, 164, d == null ? '尚无 D 副本' : '新 D · ' + d, d != null, current === 'D') +
        box(214, 224, 164, d == null ? '旧 D' : '旧 D 转发至 ' + d, false, false);
      if (d != null) {
        compact += '<path d="M214 248H179m8 -7l-8 7 8 7" stroke="var(--teal)" stroke-width="2.5" fill="none"/>';
        diagram += '<path d="M569 132V94m-7 8l7-8 7 8" stroke="var(--teal)" stroke-width="2.5" fill="none"/>';
      }
      diagram += text(20, 211, '新区偏移（字节）', 18, 'muted', 550, 'start') +
        text(660, 211, '已扫描 ' + scan + '　待扫描 ' + (free - scan) + '　空闲 ' + (80 - free), 18, 'ink', 600, 'end') +
        '<rect x="20" y="225" width="640" height="48" fill="var(--panel)" stroke="var(--rule)"/>';
      compact += text(195, 303, '新区偏移（字节）', 17, 'muted', 550) +
        '<rect x="15" y="319" width="360" height="44" fill="var(--panel)" stroke="var(--rule)"/>';
      for (const [offset, { name }] of copies) {
        const x = 20 + 8 * offset, w = 8 * size[name], pending = offset >= scan;
        diagram += `<rect x="${x}" y="225" width="${w}" height="48" stroke="var(--${pending ? 'accent' : 'teal'})" stroke-width="2" fill="var(--${pending ? 'tint' : 'paper'})"/>` +
          text(x + w / 2, 257, name, 22, pending ? 'accent' : 'teal', 700);
        const start = 15 + 4.5 * offset, width = 4.5 * size[name];
        compact += `<rect x="${start}" y="319" width="${width}" height="44" stroke="var(--${pending ? 'accent' : 'teal'})" stroke-width="2" fill="var(--${pending ? 'tint' : 'paper'})"/>` +
          text(start + width / 2, 348, name, 20, pending ? 'accent' : 'teal', 700);
      }
      const xScan = 20 + 8 * scan, xFree = 20 + 8 * free;
      diagram += text((660 + xFree) / 2, 256, '空闲', 18, 'muted', 600);
      function marker(x, caption, color, align, y = 276, font = 19) {
        return `<path d="M${x} ${y}l-8 12h16z" fill="var(--${color})"/>` +
          text(x, y + 39, caption, font, color, 650, align);
      }
      if (scan === free) diagram += marker(xScan, 'scan = free = ' + scan, 'teal', scan ? 'middle' : 'start');
      else diagram += marker(xScan, 'scan = ' + scan, 'teal', scan ? 'end' : 'start') +
        marker(xFree, 'free = ' + free, 'accent', 'start');
      const s = 15 + 4.5 * scan, f = 15 + 4.5 * free;
      compact += text((375 + f) / 2, 347, '空闲', 16, 'muted', 600);
      if (scan === free) compact += marker(s, 'scan = free = ' + scan, 'teal', scan ? 'end' : 'start', 367, 17);
      else compact += marker(s, 'scan = ' + scan, 'teal', scan ? 'end' : 'start', 367, 17) +
        marker(f, 'free = ' + free, 'accent', 'start', 367, 17);
      compact += text(195, 447, '已扫描 ' + scan + '　待扫描 ' + (free - scan) + '　空闲 ' + (80 - free), 18, 'ink', 600);
      const aria = title + '。' + root + '。scan 偏移 ' + scan + '，free 偏移 ' + free +
        '。待扫描 ' + (free - scan) + ' 字节，空闲 ' + (80 - free) + ' 字节。';
      const portrait = `<svg viewBox="0 0 390 465" role="img" aria-label="${aria}">${compact}</svg>`;
      steps.push({ title, note, portrait, html: `<svg viewBox="0 0 680 334" role="img" aria-label="${aria}">${diagram}</svg>` });
    }

    record('从根 r 开始', '上方画的是根可达的对象。B 和 C 都指向旧 D。新区有 80 字节，两个游标都指向起点。');
    const root = forward('A');
    record('复制 A，改写根引用', 'A 占 24 字节，根现在指向地址 ' + root + '。A 的两个字段仍指向旧区，等待扫描。', 'root');
    while (scan < free) {
      const { name, refs } = copies.get(scan);
      const before = free;
      for (const ref of refs) ref.address = forward(ref.target);
      scan += size[name];
      if (name === 'A') {
        record('扫描 A，按顺序复制两个孩子', children[0] + ' 放在地址 ' + refs[0].address + '，' +
          children[1] + ' 放在地址 ' + refs[1].address + '。A 的两个字段都已改写，scan 越过 A。', name);
      } else if (name === 'D') {
        record('扫描 D，队列为空', 'D 没有指针字段。两个游标在偏移 ' + free + ' 处相遇。B 和 C 共享地址 ' +
          forwarding.get('D') + '，剩余 ' + (80 - free) + ' 字节。', name);
      } else if (free > before) {
        record('扫描 ' + name + '，首次复制 D', '旧 D 留下转发地址 ' + refs[0].address + '。先改写 ' +
          name + ' 的字段，另一个引用仍指向旧 D。free 从 ' + before + ' 前进到 ' + free + '。', name);
      } else {
        record('扫描 ' + name + '，复用 D', '读到旧 D 的转发地址 ' + refs[0].address + '，只改写 ' +
          name + ' 的字段。scan 前进 ' + size[name] + ' 字节，free 保持在 ' + free + '。', name);
      }
    }
    return { label, steps };
  }

  window.lessonDemo({
    title: '两个指针怎样共用一份副本',
    intro: '上方看指针如何改写，下方看 scan 和 free 的字节偏移。交换字段扫描次序，找出谁先复制 D。',
    cases: [run('起点 0 · 先 B', 0, ['B', 'C']), run('起点 1000 · 先 B', 1000, ['B', 'C']), run('起点 0 · 先 C', 0, ['C', 'B'])]
  });
})();
