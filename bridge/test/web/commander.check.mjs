// the warning under "Put your commander into the command zone?" (table/dialogs.js commanderWarning)
export default async ({ eq, page, root }) => {
  const { commanderWarning } = await page('table/dialogs.js');
  const G = 'It stays in your graveyard and ', E = 'It stays in exile and ', T = ' (no commander tax).', NEVER = ' This question is never answered for you.';
  const BACK = 'Choose carefully: No leaves it where it can still come back.' + NEVER, CAST = 'Choose carefully: it can still be cast from there.' + NEVER;
  const TAKEN = 'Careful: if you say No, another player can take your commander.', theirs = n => `It stays in your graveyard, and ${n} can return it to the battlefield under their control.`;
  for (const [ifNot, from, important, want] of [
    [G + 'has a trigger that returns it from there to your hand' + T, 'Graveyard', 1, BACK],
    [G + 'has an ability that returns it from there to your hand' + T, 'Graveyard', 1, BACK],
    [G + 'comes back to your hand by a triggered ability' + T, 'Graveyard', 1, BACK],
    [G + 'may come back to the battlefield (persist)' + T, 'Graveyard', 1, BACK],
    [G + 'you may still cast it from there with escape' + T, 'Graveyard', 1, CAST],
    [E + 'comes back to the battlefield at the next end step' + T, 'Exile', 1, BACK],
    [E + 'may come back if Oblivion Ring leaves the battlefield' + T, 'Exile', 1, BACK],
    ['It stays in exile on an adventure, and you may still cast it from there' + T, 'Exile', 1, CAST.replace('there', 'exile')],
    ['It stays in your graveyard.', 'Graveyard', 0, ''], ['It goes to your library.', 'Library', 0, ''],
    ['It goes to your hand.', 'Hand', 1, CAST], ['It goes to your hand or library.', 'Battlefield', 1, 'Choose carefully.' + NEVER],
    [theirs('Bob'), 'Graveyard', 0, TAKEN], [theirs('Bob'), 'Graveyard', 1, TAKEN + NEVER],
    [theirs('you may still cast it'), 'Graveyard', 0, TAKEN], [theirs('under their control.'), 'Graveyard', 0, TAKEN],
    ['It stays in your graveyard. An effect can bring it back to you, but Bob can also return it under their control.', 'Graveyard', 1, TAKEN + NEVER],
    [G + 'comes back to your library, third from the top, by a triggered ability' + T, 'Graveyard', 1, BACK],
    [G + 'can come back to the battlefield by a triggered ability' + T, 'Graveyard', 1, BACK],
    [G + 'has a trigger that lets you cast it from there' + T, 'Graveyard', 1, CAST],
    [E + 'comes back to the battlefield by a triggered ability' + T, 'Exile', 1, BACK],
    [G + 'may come back if under their control leaves the battlefield.', 'Graveyard', 1, BACK],
  ]) eq(ifNot, commanderWarning({ important: !!important, from }, ifNot), want);

  // fb-0193: said when the setting "send my commander home" answers the question
  const { commanderHomeText } = await page('table/util.js'), K = 'Kilo, Apogee Mind';
  for (const [why, cm, want] of [
    ['was countered by Counterspell', { tax: 2 }, `${K} was countered by Counterspell and went back to your command zone. Casting it again costs 2 mana more`],
    ['died', { tax: 4 }, `${K} died and went back to your command zone. Casting it again costs 4 mana more`],
    [undefined, { tax: 2, taxLife: 2 }, `${K} went back to your command zone. Casting it again costs 2 life more`],
    [undefined, { tax: 0 }, `${K} went back to your command zone`], [undefined, undefined, `${K} went back to your command zone`],
  ]) eq('home: ' + want, commanderHomeText(K, why, cm), want);

  const fs = await import('node:fs'), path = await import('node:path');
  const source = fs.readFileSync(path.join(root, 'bridge/web/app/table/commander-fx.js'), 'utf8');
  const finish = source.slice(source.indexOf('  function finish() {'), source.indexOf('  function skip() {'));
  const back = { width: 1920, height: 1200 }, front = { ...back };
  let removed = 0, resolved = 0, detached = 0, cleared = 0, cancelled = 0;
  const img = { onload() {}, onerror() {}, removeAttribute(name) { if (name === 'src') removed++; } };
  const signal = new EventTarget();
  const run = new Function('opts', 'back', 'front', 'img', 'layer', 'resolveDone', 'clearTimeout', 'cancelAnimationFrame',
    `let finished = false, raf = 7, startTimer = 9; ${finish} return finish;`)(
    { signal }, back, front, img, { remove() { removed++; } }, () => resolved++,
    id => { if (id === 9) cleared++; }, id => { if (id === 7) cancelled++; });
  signal.addEventListener('abort', run);
  const remove = signal.removeEventListener.bind(signal);
  signal.removeEventListener = (...args) => { detached++; remove(...args); };
  run(); run(); signal.dispatchEvent(new Event('abort'));
  eq('finished entrance releases both full-screen canvas buffers', [back.width, back.height, front.width, front.height], [0, 0, 0, 0]);
  eq('finished entrance removes its retaining listener and pending work once', [detached, resolved, removed, cleared, cancelled, img.onload, img.onerror], [1, 1, 2, 1, 1, null, null]);
};
