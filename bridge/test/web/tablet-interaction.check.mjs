import fs from 'node:fs';
import path from 'node:path';

export default async ({ eq, page, root }) => {
  const read = f => fs.readFileSync(path.join(root, 'bridge/web/app/table', f), 'utf8').replace(/\r/g, '');
  const cut = (src, a, b) => {
    const i = src.indexOf(a), j = src.indexOf(b, i);
    if (i < 0 || j < 0) throw Error(`Missing test boundary: ${a}`);
    return src.slice(i, j);
  };
  const u = await page('table/util.js');
  const text = 'A long effect with several instructions. '.repeat(20) + '\nThe last effect remains readable.';
  const card = { id: 59, name: 'Necromancy', text, types: ['Enchantment'] };

  {
    let body, writes = 0, related = [];
    const pin = {
      hidden: true, classList: { add() {}, remove() {} },
      set innerHTML(html) { this.html = html; writes++; body = { scrollTop: 0 }; },
      querySelector: s => s === '.tw-pin-body' ? body : s === '.tw-x' ? {} : s === '.tw-pin-rel' ? { append() {} } : null,
      querySelectorAll: () => [],
    };
    const ctx = {
      me: 'You', decision: { kind: 'priority', options: [] },
      player: () => ({}), controllerOf: () => 'You', settings: { stops: { yieldTo: [] } },
      cards: { copy: t => t },
    };
    const deps = {
      ctx, pin, fetchOracle() {}, cachedUrl: () => true, imageUrl() {},
      relatedTokens: () => related, textFor: c => c.text, imgHtml: () => '',
      detailsHtml: c => `<div>${u.esc(c.text)}</div>`, closePin() { pin.hidden = true; },
      ...Object.fromEntries(['esc', 'icon', 'shortLabel', 'extraWords', 'taxWords', 'priceHtml'].map(k => [k, u[k]])),
      grantWords: () => '', whyCant: () => '',
    };
    const open = new Function(...Object.keys(deps), `let pinnedId = null, pinKey = '';
      ${cut(read('inspect.js'), '  function openPin(c) {', '  function closePin()')}
      return openPin;`)(...Object.values(deps));
    open(card);
    const first = body;
    body.scrollTop = 88;
    open(card);
    eq('unchanged Details refresh keeps its DOM and reading position', [writes, body === first, body.scrollTop], [1, true, 88]);
    const changed = { ...card, text: text + '\nA changed effect.' };
    open(changed);
    eq('changed rules refresh but preserve the reading position', [writes, body.scrollTop, pin.html.includes('A changed effect.')], [2, 88, true]);
    ctx.decision.options = [{ id: 7, card, label: 'Cast Necromancy' }];
    open(changed);
    eq('changed available actions refresh without sending the reader back to the top', [body.scrollTop, pin.html.includes('Available now')], [88, true]);
    open({ ...card, id: 60 });
    eq('another card starts at the top', body.scrollTop, 0);
    body.scrollTop = 40;
    pin.hidden = true;
    open({ ...card, id: 60 });
    eq('a closed panel reopened starts at the top', body.scrollTop, 0);
    related = [{ id: 61, name: 'Saproling Token', power: 1 }];
    open({ ...card, id: 60 });
    body.scrollTop = 40;
    const before = writes;
    related[0].power = 2;
    open({ ...card, id: 60 });
    eq('related token changes refresh without resetting the reading position', [writes - before, body.scrollTop], [1, 40]);
  }

  {
    let writes = 0;
    const textBox = { scrollTop: 0 }, side = { scrollTop: 0 }, image = {}, imageReady = [];
    const sheet = {
      dataset: {}, setAttribute() {}, querySelectorAll: () => [],
      querySelector: s => s === '.tw-lift-text' ? textBox : s === '.tw-lift-side' ? side : s === '.tw-lift-img' ? image : {},
      set innerHTML(html) { this.html = html; writes++; textBox.scrollTop = side.scrollTop = 0; },
    };
    const ctx = { findCard: () => card, inspect: { textFor: c => c.text }, cards: { typeLine: () => 'Enchantment' } };
    const deps = {
      ctx, sheet, lifted: { id: 59, e: { dataset: {}, closest: () => null } },
      realOpts: () => [], zoneOf: () => 'hand', cachedUrl: () => null, largeUrl: x => x,
      imageUrl: () => new Promise(resolve => imageReady.push(resolve)),
      play() {}, secondTap() {}, close() {}, place() {}, openedAt: 0,
      ...Object.fromEntries(['esc', 'icon', 'manaPips', 'richText', 'readableTypes'].map(k => [k, u[k]])),
    };
    const fill = new Function(...Object.keys(deps), `${cut(read('touch.js'), '  function fill() {', '\n  /**')}
      return fill;`)(...Object.values(deps));
    fill();
    eq('the first touch preview contains the final rules line beyond 400 characters', sheet.html.includes('The last effect remains readable.'), true);
    eq('the full rules text has its own scrollable region', /class="tw-lift-text"/.test(sheet.html), true);
    textBox.scrollTop = 88; side.scrollTop = 31;
    fill();
    eq('a refreshed touch sheet preserves both reading positions', [textBox.scrollTop, side.scrollTop], [88, 31]);
    for (const resolve of imageReady) resolve('card-image');
    await Promise.resolve();
    eq('a late picture does not rebuild or reset the rules scroller', [writes, textBox.scrollTop, image.innerHTML.includes('src="card-image"')], [2, 88, true]);
    const css = read('touch.css');
    eq('rules scroll without shrinking into the buttons', /\.tw-lift-text \{[^}]*flex: none;[^}]*max-height: 12em;[^}]*overflow-y: auto/.test(css), true);
  }

  {
    const src = read('table.js');
    const branch = cut(src, "      if (!small && root.classList.contains('tw-touch') && r.dataset.row === 'land'", '      // 2026-12-18 (QA: crowded opponents');
    const fit = (count, avail, touch = true, small = false) => {
      const classes = new Set(['tw-squeezed']);
      const r = {
        dataset: { row: 'land' }, _cw: 64, _ov: '61px',
        closest: () => ({}), style: { setProperty(k, v) { this[k] = v; } },
        classList: {
          toggle(k, on) { if (on) classes.add(k); else classes.delete(k); },
          remove: k => classes.delete(k),
        },
      };
      new Function('jobs', 'root', 'small', 'CH', `for (const [r, total, count, avail] of jobs) { const gap = 6; ${branch} }`)(
        [[r, count * 64, count, avail]], { classList: { contains: () => touch } }, small, 1.396);
      return [classes.has('tw-p2-rscroll'), classes.has('tw-squeezed'), r._ov];
    };
    eq('a crowded touch land row scrolls instead of overlapping', fit(12, 251), [true, false, '0px']);
    eq('lands that fit remain spaced without a scrolling strip', fit(2, 300), [false, false, '0px']);
    eq('an empty land row does not scroll', fit(0, 251), [false, false, '0px']);
    eq('the mouse layout is unchanged', fit(12, 251, false), [false, true, '61px']);
    eq('the compact phone layout keeps its existing land-stack behavior', fit(12, 251, true, true), [false, true, '61px']);
  }
};
