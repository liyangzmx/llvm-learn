(() => {
  'use strict';

  // Only the paths used by the fixed examples: if, [a-z]+, =, +,
  // decimal integers and a decimal integer followed by a complete exponent.
  const outputs = {
    i: ['ID'], if: ['IF', 'ID'], name: ['ID'], equal: ['ASSIGN'], plus: ['PLUS'],
    zero: ['INT'], integer: ['INT'], exponent: ['FLOAT']
  };
  function step(q, c) {
    const digit = /[0-9]/.test(c), letter = /[a-z]/.test(c);
    switch (q) {
      case 'start':
        if (letter) return c === 'i' ? 'i' : 'name';
        if (digit) return c === '0' ? 'zero' : 'integer';
        if (c === '=') return 'equal';
        if (c === '+') return 'plus';
        break;
      case 'i':
        if (c === 'f') return 'if';
        // Other lowercase letters continue only the identifier.
        if (letter) return 'name';
        break;
      case 'if': case 'name':
        if (letter) return 'name';
        break;
      case 'zero': case 'integer': case 'leadingZeros':
        if (digit) return q === 'integer' ? 'integer' : 'leadingZeros';
        if (c === 'e' || c === 'E') return 'e';
        break;
      case 'e':
        if (c === '+' || c === '-') return 'sign';
        if (digit) return 'exponent';
        break;
      case 'sign': case 'exponent':
        if (digit) return 'exponent';
        break;
    }
    return null;
  }

  function text(x, y, value, size = 18, color = 'ink', bold = false) {
    return `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}"
      style="fill:var(--${color});font-weight:${bold ? 700 : 500}">${value}</text>`;
  }
  function path(d, color, w = 2) {
    return `<path d="${d}" stroke="var(--${color})" stroke-width="${w}" fill="none"
      stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  function trace(input) {
    const steps = [], tokens = [];
    let p = 0, j = 0, best = null, q = 'start';
    function draw(event, previous, portrait) {
      const pitch = portrait ? 48 : 78;
      const x = i => (portrait ? 200 : 340) + (i - input.length / 2) * pitch;
      const probe = input.slice(p, j) || '空';
      const matches = (outputs[q] || []).join('、') || '无';
      const saved = best ? `(${best.end}, ${best.kind})` : '无';
      const result = tokens.join('  ') || '暂无';
      const rollback = p < previous && event === 'commit';
      const desc = `p 为 ${p}，j 为 ${j}，试读 ${probe}，最近成功 ${saved}，已交出 ${result}。`;
      let svg = `<svg viewBox="0 0 ${portrait ? '400 450' : '680 322'}" role="img" aria-label="${desc}">`;
      function pointer(at, label, color) {
        const spread = portrait && j === p + 1 ? (at === p ? -9 : 9) : 0;
        return text(x(at) + spread, 25, label, 18, color, true)
          + path(`M${x(at)} 33v19m-6 -7l6 7 6 -7`, color, 2.5);
      }
      if (p === j) svg += pointer(p, 'p = j = ' + p, 'ink');
      else svg += pointer(p, 'p = ' + p, 'teal') + pointer(j, 'j = ' + j, 'accent');
      [...input].forEach((c, i) => {
        const failed = event === 'fail' && i === j;
        const savedPart = best && i >= p && i < best.end;
        const pending = i >= p && i < j && !savedPart;
        const color = failed || pending ? 'accent' : savedPart ? 'teal' : 'rule';
        svg += `<rect x="${x(i) + 3}" y="60" width="${pitch - 6}" height="46" rx="6"
          fill="var(--${pending ? 'tint' : i < p ? 'panel' : 'paper'})"
          stroke="var(--${color})" stroke-width="${failed || pending || savedPart ? 2.5 : 1.4}"
          stroke-dasharray="${failed ? '5 4' : 'none'}"/>`
          + text(x(i) + pitch / 2, 91, c, 23, i < p ? 'muted' : color === 'rule' ? 'ink' : color, i >= p);
        if (i < p) svg += path(`M${x(i) + (portrait ? 12 : 21)} 99h${portrait ? 24 : 36}`, 'muted');
      });
      for (let i = 0; i <= input.length; ++i) svg += text(x(i), 128, i, 16, 'muted');
      if (rollback) {
        svg += path(`M${x(previous)} 145H${x(p)}l9 -6m-9 6l9 6`, 'accent', 3)
          + text((x(previous) + x(p)) / 2, 169, `退回 ${previous - p} 格`, 17, 'accent', true);
      } else if (best) {
        svg += path(`M${x(p)} 138v8H${x(best.end)}v-8`, 'teal', 2.5)
          + text((x(p) + x(best.end)) / 2, 169, `候选 ${input.slice(p, best.end)}`, 17, 'teal', true);
      } else {
        const hint = event === 'fail' ? '没有可用的候选' : p === input.length ? '已到输入末尾' : '从位置 ' + p + ' 开始找下一个词';
        svg += text(portrait ? 200 : 340, 161, hint, 17, 'muted');
      }
      svg += portrait
        ? '<rect x="10" y="182" width="380" height="129" rx="8" fill="var(--panel)"/>'
          + path('M25 225H375 M25 268H375', 'rule', 1.5)
        : '<rect x="10" y="182" width="660" height="72" rx="8" fill="var(--panel)"/>'
          + path('M230 193V243 M450 193V243', 'rule', 1.5);
      ['试读区间 [p, j)', '整段能匹配的规则', '最近成功 best'].forEach((s, k) => {
        const y = 210 + k * 43;
        svg += text(portrait ? 102 : 120 + k * 220, portrait ? y : 207, s, 16, 'muted')
          + text(portrait ? 284 : 120 + k * 220, portrait ? y : 239, [probe, matches, saved][k],
            20, k === 2 && best ? 'teal' : 'ink', true);
      });
      svg += text(portrait ? 200 : 59, portrait ? 338 : 298, '已交出', 18, 'muted', true);
      let cursor = 117;
      if (!tokens.length) svg += text(portrait ? 200 : cursor + 20, portrait ? 383 : 298, '暂无', 18, 'muted');
      tokens.forEach((token, k) => {
        const w = portrait ? 181 : token.length * 11 + 22;
        const y = portrait ? 350 + Math.floor(k / 2) * 48 : 270;
        if (portrait) cursor = 13 + k % 2 * 193;
        const newToken = event === 'commit' && k === tokens.length - 1;
        svg += `<rect x="${cursor}" y="${y}" width="${w}" height="42" rx="6"
          fill="var(--${newToken ? 'tint' : 'paper'})" stroke="var(--${newToken ? 'accent' : 'rule'})"
          stroke-width="${newToken ? 2.5 : 1.5}"/>`
          + text(cursor + w / 2, y + 28, token, 17, newToken ? 'accent' : 'ink', newToken);
        cursor += w + 9;
      });
      return svg + '</svg>';
    }
    function frame(title, note, event = '', previous = j) {
      steps.push({title, note, html: draw(event, previous, false), portrait: draw(event, previous, true)});
    }

    frame('把起点和试探位置放在一起', 'p 之前的词已经交出。j 指向下一个要试的字符，best 只在有规则成功时更新。');
    while (p < input.length) {
      while (j < input.length) {
        const c = input[j], t = step(q, c);
        if (t === null) break;
        q = t;
        j++;
        const kinds = outputs[q];
        if (!kinds) {
          const need = q === 'e' ? '指数可以再接一个符号，但至少要有一位数字。'
            : q === 'sign' ? '符号后还缺指数数字。' : '带前导零的多位数字尚不能匹配 INT。';
          frame(`试过 ${c}，保留旧的 best`, need + `因此 j 前进到 ${j}，最近的成功位置仍在 ${best.end}。`);
          continue;
        }
        const old = best;
        best = {end: j, kind: kinds[0]};
        let reason = '先记下成功位置。还有字符时，要继续试探能否匹配更长的词。';
        if (kinds.length > 1) reason = 'IF 和 ID 都能匹配 if。长度相同才比优先级，排在前面的 IF 胜出。';
        else if (old && old.kind === 'IF') reason = '名字继续延长，关键字路径已经结束。较长的 ID 取代了 IF。';
        else if (q === 'exponent') reason = '这次凑齐了指数数字，FLOAT 比原来的 INT 长，最近的成功位置随之更新。';
        frame(`读到 ${input.slice(p, j)}，记下 ${best.kind}`, reason);
      }
      const atEnd = j === input.length;
      const stop = atEnd ? '试探已到末尾' : `试探 ${input[j]} 失败`;
      const why = atEnd ? '没有更多字符可以试。' : `虚框里的 ${input[j]} 没有被消费，j 停在 ${j}。`;
      const distance = best && j - best.end;
      const decision = !best ? '没有任何规则成功，按 BAD 处理一个字符。'
        : distance ? `最近的成功位置是 ${best.end}，要把 ${input.slice(best.end, j)} 留给下一轮。`
        : `最近的成功位置也是 ${j}，可以交出 ${best.kind}。`;
      frame(stop, why + decision, 'fail');

      const previous = j, start = p;
      p = best ? best.end : p + 1;
      const token = (best ? best.kind : 'BAD') + '(' + input.slice(start, p) + ')';
      tokens.push(token);
      j = p;
      q = 'start';
      best = null;
      const next = p === input.length ? '输入已经用完，下一次扫描返回 END。'
        : `从位置 ${p} 的 ${input[p]} 重新开始，清空 best。`;
      frame('交出 ' + token, `只取区间 [${start}, ${p})。${next}`, 'commit', previous);
    }
    return {label: input, steps};
  }
  window.lessonDemo({
    title: '试探到哪里，词就在哪里结束吗？',
    intro: '跟着 j 试读，用括线核对最近成功的前缀。换成 ifx=if，比较长度和规则次序各在何时起作用。',
    cases: ['12e+x', 'ifx=if', '12e+3', '12e+', 'if?x'].map(trace)
  });
})();
