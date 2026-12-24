// Node 22+. Read-only checks in the running debug WebView via a temporary ADB forward.
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8' }).trim();
assert.equal(adb('shell', 'getprop', 'ro.product.model'), 'SM-X200');
const pid = adb('shell', 'pidof', '-s', 'app.proliferate');
assert.match(pid, /^\d+$/);
const port = adb('forward', 'tcp:0', 'localabstract:webview_devtools_remote_' + pid);

async function checkApp() {
  const get = async (path, options) => {
    const response = await fetch('/api/' + path, { cache: 'no-store', ...options });
    if (!response.ok) throw Error(path + ' HTTP ' + response.status);
    return response.json();
  };
  const state = await get('status');
  if (!state.ready) throw Error('Wait for the card database to finish loading');
  const samples = [];
  for (let i = 0; i < 12; i++) {
    const start = performance.now();
    await get('status');
    samples.push(Math.round(performance.now() - start));
  }
  const card = await get('card?name=Sol%20Ring');
  const start = performance.now();
  const deck = await get('deckfile?name=precon:Mutant%20Menace');
  if (!deck.text) throw Error(deck.error || 'Missing precon');
  const loadMs = Math.round(performance.now() - start);
  const checks = [];
  for (let i = 0; i < 5; i++) {
    const then = performance.now();
    const result = await get('check', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: deck.text, format: 'commander' }) });
    checks.push({ ok: result.ok, cards: result.cards, commanders: result.commanders, ms: Math.round(performance.now() - then) });
  }
  const ordered = [...samples].sort((a, b) => a - b);
  return { platform: state.platform, online: state.online, ready: state.ready, card: card.name,
    statusMedianMs: (ordered[5] + ordered[6]) / 2,
    viewport: [innerWidth, innerHeight], device: document.documentElement.dataset.device,
    statusMs: samples, loadMs, checks };
}

let socket;
const table = process.argv.includes('--table');
function checkTable() {
  const hand = document.querySelector('.tw-table .tw-hand');
  if (!hand) throw Error('Open a game with cards in hand first');
  const cards = [...hand.querySelectorAll(':scope > .tw-card')].map(e => e.getBoundingClientRect());
  const zones = [...document.querySelectorAll('.tw-table button.tw-zone')].filter(e => e.offsetWidth);
  return {
    size: [innerWidth, innerHeight], cards: cards.length,
    landscapeTablet: document.documentElement.matches('.tablet.touch.landscape'),
    clippedBelow: cards.filter(r => r.bottom > innerHeight + 1).length,
    minZoneHeight: Math.min(...zones.map(e => e.offsetHeight)),
    stack: !!document.querySelector('.tw-stack'),
  };
}
try {
  const pages = await (await fetch('http://127.0.0.1:' + port + '/json')).json();
  const page = pages.find(p => /^http:\/\/127\.0\.0\.1:\d+\/app\//.test(p.url));
  assert.ok(page, 'Open the debug app first');
  socket = new WebSocket(page.webSocketDebuggerUrl);
  const result = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error('WebView timed out')), 60000);
    timeout.unref();
    socket.onopen = () => socket.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate',
      params: { expression: '(' + (table ? checkTable : checkApp).toString() + ')()', awaitPromise: true, returnByValue: true } }));
    socket.onerror = () => reject(Error('WebView connection failed'));
    socket.onmessage = event => {
      const reply = JSON.parse(event.data);
      if (reply.id !== 1) return;
      clearTimeout(timeout);
      if (reply.error || reply.result.exceptionDetails) reject(Error(reply.error?.message || reply.result.result.description));
      else resolve(reply.result.result.value);
    };
  });
  console.log(JSON.stringify(result));
  if (table) {
    assert.ok(result.cards > 0);
    assert.equal(result.clippedBelow, 0);
    if (result.landscapeTablet) assert.ok(result.minZoneHeight >= 44);
  } else {
    assert.equal(result.platform, 'android');
    assert.equal(result.online, false);
    assert.equal(result.card, 'Sol Ring');
    for (const deck of result.checks) {
      assert.equal(deck.ok, true);
      assert.equal(deck.cards, 100);
      assert.ok(deck.commanders.length);
    }
  }
} finally {
  socket?.close();
  adb('forward', '--remove', 'tcp:' + port);
}
