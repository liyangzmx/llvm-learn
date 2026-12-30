(() => {
  'use strict';
  const initial = [[1, 2, 3, 4], [0, 0, 0, 10], [0, 0, 0, 20]];
  const copy = () => initial.map(row => row.slice());
  const domain = [[1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]];
  const reference = copy();
  for (const [i, j] of domain) reference[i][j] = reference[i - 1][j + 1] + 1;

  const text = (x, y, value, size = 19, color = 'ink', weight = 500, anchor = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" style="fill:var(--${color})">${value}</text>`;
  const pair = ([i, j]) => '(' + i + ', ' + j + ')';
  const cell = ([i, j]) => 'a[' + i + '][' + j + ']';
  const distance = (a, b) => [b[0] - a[0], b[1] - a[1]];
  const compare = (a, b) => a[0] - b[0] || a[1] - b[1];

  function run(label, formula, time) {
    const order = domain.slice().sort((a, b) => compare(time(...a), time(...b)));
    const when = (i, j) => order.findIndex(([r, c]) => r === i && c === j);
    // Only reads whose source also occurs in the iteration domain have a producer.
    const edges = [];
    for (const [i, j] of domain) {
      const producer = when(i - 1, j + 1), consumer = when(i, j);
      if (producer >= 0) edges.push({ producer, consumer });
    }
    const legal = edges.every(e => e.producer < e.consumer);
    const delta = distance(time(...order[edges[0].producer]), time(...order[edges[0].consumer]));
    const matrix = copy(), steps = [];

    function draw(k, title, portrait = false) {
      const [row, col] = order[k] || [-1, -1];
      const timing = 'θ(i, j) = ' + formula;
      const direction = '距离 ' + pair(delta).replace('-', '−') + (legal ? '　顺序合法' : '　依赖逆序');
      let plot = text(portrait ? 9 : 16, 31, timing, portrait ? 17 : 21, 'ink', 650, 'start') +
        text(portrait ? 381 : 660, 31, direction, portrait ? 16 : 20, legal ? 'teal' : 'accent', 650, 'end');
      for (let j = 0; j < 4; j++) plot += text(88 + 84 * j, 68, 'j = ' + j, 17, 'muted');
      for (let i = 0; i < 3; i++) {
        plot += text(23, 111 + i * 56, 'i=' + i, 17, 'muted');
        for (let j = 0; j < 4; j++) {
          const x = 88 + j * 84, y = 105 + i * 56;
          const write = row === i && col === j, read = i === row - 1 && j === col + 1;
          const step = when(i, j), done = step >= 0 && step <= k;
          const error = done && matrix[i][j] !== reference[i][j];
          const border = read ? 'teal' : write || error ? 'accent' : 'rule';
          const fill = write || error ? 'tint' : step < 0 || done ? 'paper' : 'panel';
          plot += `<rect x="${x - 39}" y="${y - 25}" width="78" height="50" rx="6" fill="var(--${fill})" stroke="var(--${border})" stroke-width="${write || read ? 3 : 1.5}"/>` +
            text(x, y + 9, matrix[i][j], 26, read ? 'teal' : write || error ? 'accent' : 'ink', 650);
          if (error) plot += text(x + 25, y + 6, '×', 20, 'accent', 700);
          else if (done && !write) plot += text(x + 25, y + 6, '✓', 16, 'teal', 700);
        }
      }
      if (k >= 0) {
        // The arrow starts at the read operand, one row above and one column right.
        const x = 88 + col * 84, y = 105 + row * 56;
        plot += `<path d="M${x + 60} ${y - 40}l-36 24m4 -11l-4 11 12 0" stroke="var(--teal)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
      }
      if (portrait) {
        plot += text(10, 270, '箭头从读处指向写处', 16, 'teal', 600, 'start') +
          text(380, 270, '✓ 正确　× 结果不同', 16, 'muted', 550, 'end') +
          text(195, 304, '循环内写入 → 使用', 17, 'muted', 600);
      } else plot += text(531, 68, '循环内写入 → 使用', 18, 'muted', 600);
      edges.forEach(({ producer, consumer }, index) => {
        const y = 80 + index * 84, forward = producer < consumer;
        const active = k === producer || k === consumer, color = forward ? 'teal' : 'accent';
        if (portrait) {
          const x = 9 + index * 191;
          plot += `<rect x="${x}" y="316" width="181" height="72" rx="7" stroke="var(--${active ? color : 'rule'})" stroke-width="${active ? 2.5 : 1.5}" fill="var(--${active && !forward ? 'tint' : 'paper'})"/>` +
            text(x + 91, 344, pair(order[producer]) + ' → ' + pair(order[consumer]), 19, 'ink', 650) +
            text(x + 91, 373, '第 ' + (producer + 1) + ' 步 → 第 ' + (consumer + 1) + ' 步 · ' + (forward ? '先写' : '先读'), 15, color, 600);
          return;
        }
        plot += `<rect x="400" y="${y}" width="262" height="77" rx="7" stroke="var(--${active ? color : 'rule'})" stroke-width="${active ? 2.5 : 1.5}" fill="var(--${active && !forward ? 'tint' : 'paper'})"/>` +
          text(531, y + 30, pair(order[producer]) + ' → ' + pair(order[consumer]), 21, 'ink', 650) +
          text(531, y + 60, '第 ' + (producer + 1) + ' 步 → 第 ' + (consumer + 1) + ' 步　' +
            (forward ? '先写' : '先读'), 18, color, 600);
      });
      if (!portrait) plot += text(16, 274, '箭头从读位置指向写位置', 17, 'teal', 600, 'start') +
        text(663, 274, '✓ 已写对　× 与逐行结果不同', 17, 'muted', 500, 'end');
      order.forEach((p, index) => {
        const x = portrait ? 9 + 63 * index : 16 + 109 * index, current = k === index;
        const w = portrait ? 57 : 102, y = portrait ? 406 : 291;
        plot += `<rect x="${x}" y="${y}" width="${w}" height="43" rx="7" fill="var(--${current ? 'tint' : index < k ? 'paper' : 'panel'})" stroke="var(--${current ? 'accent' : 'rule'})" stroke-width="${current ? 2.5 : 1.5}"/>` +
          text(x + w / 2, y + 29, pair(p), portrait ? 16 : 20, current ? 'accent' : index < k ? 'teal' : 'ink', 650);
      });
      const values = matrix.map(r => r.join('、')).join('。');
      const dimensions = portrait ? '390 462' : '680 350';
      return `<svg viewBox="0 0 ${dimensions}" role="img" aria-label="${title}。时序 ${formula}。矩阵各行依次为 ${values}。">${plot}</svg>`;
    }

    function record(k, title, note) {
      const portraitNote = k < 0 ? '按最下方六个坐标依次写入。第 0 行和第 3 列是边界。矩阵下方列出了两条内部依赖的写入和使用步次。' : note;
      steps.push({ title, note, portraitNote, html: draw(k, title), portrait: draw(k, title, true) });
    }
    record(-1, '从同一份矩阵出发', '按下方六个坐标依次写入。第 0 行和第 3 列是边界。右侧列出两条内部依赖各自发生的步次。');
    let wrong = 0;
    order.forEach(([i, j], k) => {
      const src = [i - 1, j + 1], producer = when(...src);
      const read = matrix[i - 1][j + 1];
      matrix[i][j] = read + 1;
      if (matrix[i][j] !== reference[i][j]) wrong++;
      let note;
      if (producer < 0) {
        note = cell(src) + ' 是边界，初值 ' + read + ' 可直接使用。';
      } else if (producer > k) {
        note = cell(src) + ' 到第 ' + (producer + 1) + ' 步才会更新。这里提前读到旧值 ' +
          read + '，按逐行次序本应写入 ' + reference[i][j] + '。';
      } else {
        note = '第 ' + (producer + 1) + ' 步已写入 ' + cell(src) + '，本步读到新值 ' + read + '。';
      }
      if (k === order.length - 1) {
        note += '最后一行得到 ' + matrix[2].join('、') + '，' + (wrong ? '有 ' + wrong + ' 处错误。' : '与逐行结果一致。');
      }
      record(k, cell([i, j]) + ' ← ' + read + ' + 1 = ' + matrix[i][j], note);
    });
    return { label, steps };
  }

  window.lessonDemo({
    title: '交换内外层后，哪一步读到了旧值',
    intro: '先走两步，再切换遍历次序。比较同一个读位置何时被写入，以及第 2 行最终得到的数。',
    cases: [
      run('直接交换', '(j, i)', (i, j) => [j, i]),
      run('原来逐行', '(i, j)', (i, j) => [i, j]),
      run('斜线分组', '(i + j, i)', (i, j) => [i + j, i]),
      run('外层 j 倒序', '(−j, i)', (i, j) => [-j, i])
    ]
  });
})();
