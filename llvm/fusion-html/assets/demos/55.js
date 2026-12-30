(() => {
  'use strict';
  const text = (x, y, value, size = 19, color = 'ink', weight = 500, anchor = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" style="fill:var(--${color})">${value}</text>`;
  function box(x, y, w, h, selected, filled = false) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="var(--${selected ? 'tint' : filled ? 'paper' : 'panel'})" stroke="var(--${selected ? 'accent' : 'rule'})" stroke-width="${selected ? 2.5 : 1.5}"/>`;
  }
  function picture(summary, content, count, misses, extra, portrait = false) {
    const stats = '命中 ' + (count - misses) + ' 次　缺失 ' + misses + ' 次';
    if (portrait) {
      return `<svg viewBox="0 0 390 434" role="img" aria-label="${summary}。${stats}。${extra}。">
        ${content}
        <path d="M10 355H380" stroke="var(--rule)" stroke-width="1.5"/>
        ${text(195, 387, stats, 20, 'ink', 650)}
        ${text(195, 418, extra, 18, 'teal', 650)}
      </svg>`;
    }
    return `<svg viewBox="0 0 680 336" role="img" aria-label="${summary}。${stats}。${extra}。">
      ${content}
      <path d="M16 279H664" stroke="var(--rule)" stroke-width="1.5"/>
      ${text(16, 315, stats, 21, 'ink', 650, 'start')}
      ${text(664, 315, extra, 20, 'teal', 650, 'end')}
    </svg>`;
  }

  function twoWays(fourth) {
    const addresses = [0, 128, 0, fourth, 128, 0];
    // Each set keeps its own MRU-to-LRU ordering, independent of physical way number.
    const groups = Array.from({ length: 8 }, () => []);
    const seen = new Set(), outcomes = [], steps = [];
    let misses = 0;

    function record(title, note, current, victim) {
      let compact = current
        ? text(195, 26, '地址 ' + current.address + ' → 块 ' + current.block + '（偏移 ' + (current.address % 16) + '）', 19, 'ink', 650) +
          text(195, 54, '组 ' + current.set + '　标记 ' + current.tag, 18, 'teal', 650)
        : text(195, 26, '256 字节　·　每行 16 字节', 19, 'ink', 650) +
          text(195, 54, '共 8 组，每组 2 路', 18, 'muted', 600);
      const timeline = addresses.map((address, index) => {
        const x = 16 + index * 109, status = outcomes[index], active = index === outcomes.length - 1;
        const px = 10 + index % 3 * 126, py = 69 + Math.floor(index / 3) * 67;
        const resultColor = status === '命中' ? 'teal' : status ? 'accent' : 'muted';
        compact += box(px, py, 118, 60, active, !!status) +
          text(px + 10, py + 25, (index + 1) + '.', 15, 'muted', 500, 'start') +
          text(px + 60, py + 25, address, 21, active ? 'accent' : 'ink', 700) +
          text(px + 59, py + 49, status || '待访问', 16, resultColor, 600);
        return box(x, 45, 103, 64, active, !!status) +
          text(x + 51, 72, address, 22, active ? 'accent' : 'ink', 700) +
          text(x + 51, 98, status || '待访问', 17, resultColor, 600);
      }).join('');
      // Only groups 0 and 1 occur in either of the two fixed traces.
      compact += text(135, 226, '最近使用', 17, 'muted') + text(301, 226, '较早使用', 17, 'muted');
      const rows = groups.slice(0, 2).map((group, index) => {
        const y = 154 + index * 58, active = current && current.set === index;
        const py = 239 + index * 55;
        compact += text(28, py + 30, '组 ' + index, 17, active ? 'accent' : 'ink', 650);
        return text(64, y + 31, '组 ' + index, 20, active ? 'accent' : 'ink', 650) +
          [0, 1].map(rank => {
            const x = 122 + rank * 274, b = group[rank], marked = active && rank === 0;
            const label = b == null ? '空' : '块 ' + b + '　标记 ' + Math.floor(b / 8);
            const color = marked ? 'accent' : b == null ? 'muted' : 'ink';
            const px = 56 + rank * 166;
            compact += box(px, py, 158, 46, marked, b != null) +
              text(px + 79, py + 30, label, 17, color, 600);
            return box(x, y, 267, 47, marked, b != null) + text(x + 133, y + 31, label, 20, color, 600);
          }).join('');
      }).join('');
      const header = current
        ? '地址 ' + current.address + '　→　块 ' + current.block + '（偏移 ' + (current.address % 16) + '）　→　组 ' + current.set + '　→　标记 ' + current.tag
        : '256 字节　·　每行 16 字节　·　8 组，每组 2 路';
      const content = text(16, 30, header, 20, 'ink', 650, 'start') + timeline +
        text(255, 139, '最近使用', 18, 'muted') + text(529, 139, '较早使用', 18, 'muted') + rows;
      const extra = victim == null ? '未淘汰' : '淘汰块 ' + victim;
      const summary = header + '。组 0 从近到远为 ' + (groups[0].join('、') || '空') +
        '，组 1 为 ' + (groups[1].join('、') || '空');
      const portrait = picture(summary, compact, outcomes.length, misses, extra, true);
      const portraitNote = outcomes.length ? note : '上方六个地址按编号依次访问。下方每组左边是最近使用的块，右边是较早使用的块。其余六组始终为空。';
      steps.push({ title, note, portraitNote, portrait, html: picture(summary, content, outcomes.length, misses, extra) });
    }

    record('从空缓存开始', '上排是六个字节地址。下面按使用时间排列组内的两个块，左边最近。其余六组始终为空。');
    for (const address of addresses) {
      const block = Math.floor(address / 16), set = block % 8, tag = Math.floor(block / 8);
      const group = groups[set], rank = group.indexOf(block);
      let victim = null, status, note;
      if (rank >= 0) {
        status = '命中';
        group.splice(rank, 1);
        note = '组 ' + set + ' 里已有标记 ' + tag + '。块 ' + block + ' 成为最近使用的块，' +
          (group.length ? '若下次需要替换，将先换出块 ' + group[0] + '。' : '无需装入新行。');
      } else {
        misses++;
        // There are only three distinct blocks, so a 16-line fully associative
        // cache would keep all of them. A repeated miss here is a conflict miss.
        status = seen.has(block) ? '冲突缺失' : '冷缺失';
        if (group.length === 2) victim = group.pop();
        note = victim == null
          ? '块 ' + block + ' 首次出现。' + block + ' 除以 8 的余数是 ' + set + '，直接占用组 ' + set + ' 的空位。'
          : '组 ' + set + ' 已满。块 ' + group[0] + ' 刚被访问，按 LRU 换出更久未用的块 ' + victim + '。';
      }
      group.unshift(block);
      seen.add(block);
      outcomes.push(status);
      if (outcomes.length === addresses.length) {
        note += '共 ' + seen.size + ' 次冷缺失，' + (misses - seen.size) + ' 次冲突缺失。';
      }
      record('访问地址 ' + address + '，' + status, note, { address, block, set, tag }, victim);
    }
    return { label: '两路 · 第四次读 ' + fourth, steps };
  }

  // A different model from the set-associative exercise. Show the first 17 reads,
  // including the first crossing of a 64-byte line, with no prefetch or eviction.
  function scan(offset) {
    const steps = [], loaded = new Set();
    const slots = 64 / 4, skip = offset / 4;
    function record(title, note, i) {
      let diagram = text(16, 31, '每行 64 字节　·　每格 4 字节', 20, 'ink', 650, 'start') +
        text(664, 31, '首项偏移 ' + offset + ' 字节', 19, 'muted', 550, 'end');
      // Wrap the sixteen slots to two rows, with a single header per cache line.
      let compact = text(10, 27, '行长 64 字节 · 每格 4 字节', 16, 'ink', 650, 'start') +
        text(380, 27, '首项偏移 ' + offset + ' 字节', 16, 'muted', 550, 'end');
      for (let line = 0; line < 2; line++) {
        const y = 69 + line * 105, ready = loaded.has(line);
        const first = line * slots - skip, py = 65 + line * 155;
        const status = '第 ' + (line + 1) + ' 行　' + (ready ? '已装入' : '未装入');
        const range = '数组下标 ' + Math.max(0, first) + '–' + (first + slots - 1);
        diagram += text(16, y, status, 18, ready ? 'teal' : 'muted', 600, 'start') +
          text(664, y, range, 18, 'muted', 500, 'end');
        compact += text(10, py, status, 17, ready ? 'teal' : 'muted', 600, 'start') +
          text(380, py, range, 17, 'muted', 500, 'end');
        for (let j = 0; j < slots; j++) {
          const x = 16 + j * 40.65, k = first + j, selected = i >= 0 && k === i;
          const read = k >= 0 && k <= i;
          const sx = 10 + (j % 8) * 47, sy = py + 12 + Math.floor(j / 8) * 54;
          const color = selected ? 'accent' : read ? 'teal' : 'muted';
          compact += box(sx, sy, 41, 41, selected, ready) +
            text(sx + 20.5, sy + 27, k < 0 ? '—' : k, 19, color, read ? 700 : 500);
          if (read) compact += `<path d="M${sx + 8} ${sy + 46}h25" stroke="var(--teal)" stroke-width="3"/>`;
          diagram += box(x, y + 11, 38, 48, selected, ready) +
            text(x + 19, y + 42, k < 0 ? '—' : k, 19, color, read ? 700 : 500);
          if (read) diagram += `<path d="M${x + 7} ${y + 66}h24" stroke="var(--teal)" stroke-width="3"/>`;
        }
      }
      const pos = i < 0 ? '尚未读取' : 'a[' + i + '] 的行内偏移 ' + ((offset + 4 * i) % 64) + ' 字节';
      const portrait = picture(title, compact, i + 1, loaded.size, pos, true);
      const portraitNote = i < 0 ? '每个缓存行的 16 格分两排画出。格内数字是数组下标，短横表示数组之前的空间，下划线标出已读项。忽略预取和替换。' : note;
      steps.push({ title, note, portraitNote, portrait, html: picture(title, diagram, i + 1, loaded.size, pos) });
    }
    record('跟踪前 17 次连续读取', '格中数字是数组下标，短横占位表示数组之前的空间。下划线标出已读项。忽略预取和替换。', -1);
    for (let i = 0; i < 17; i++) {
      const delta = offset + 4 * i, line = Math.floor(delta / 64);
      const hit = loaded.has(line);
      loaded.add(line);
      const from = Math.max(0, line * slots - skip), to = (line + 1) * slots - skip - 1;
      let note = hit
        ? '相对第一行起点的字节偏移为 ' + delta + '，仍落在已装入的第 ' + (line + 1) + ' 行。'
        : '装入整行，覆盖 a[' + from + '] 到 a[' + to + ']。一次只读一个整数，其余项也随行到达。';
      if (i === 16) {
        const total = Math.floor((offset + 4 * 1024 - 1) / 64) + 1;
        note += '若读满 1024 项，共缺失 ' + total + ' 次，命中 ' + (1024 - total) + ' 次。';
      }
      record('读取 a[' + i + ']，' + (hit ? '命中' : '冷缺失'), note, i);
    }
    return { label: offset ? '顺序 · 偏移 4 字节' : '顺序 · 对齐', steps };
  }

  window.lessonDemo({
    title: '一次命中如何改变下一次淘汰',
    intro: '比较第四次读取 256 和 272 的结果。切到顺序读取，观察 64 字节缓存行在哪个下标换行。',
    cases: [twoWays(256), twoWays(272), scan(0), scan(4)]
  });
})();
