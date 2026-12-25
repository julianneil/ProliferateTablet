import fs from 'node:fs';
import path from 'node:path';

export default async ({ eq, root }) => {
  const source = fs.readFileSync(path.join(root, 'bridge/web/app/table/table.js'), 'utf8');
  const start = source.indexOf('  function fitStackText() {');
  const body = source.slice(start, source.indexOf('\n  // ---------------------------------------------------------------- arrows', start));
  let writes = 0;
  const card = { offsetHeight: 90 };
  const item = { firstElementChild: card, offsetHeight: 110 };
  const paragraph = () => ({
    textContent: 'An ability resolves', clientWidth: 150, clientHeight: 20, scrollHeight: 20,
    style: { set webkitLineClamp(value) { writes++; } },
    closest: () => item, removeAttribute: () => {},
  });
  let ps = [paragraph()], top = ps[0], font = '14px sans-serif';
  const list = {
    clientWidth: 200, clientHeight: 300, scrollHeight: 200,
    querySelectorAll: () => ps, querySelector: () => top,
  };
  const fit = new Function('$', 'getComputedStyle', `let stackFit = null; ${body} return fitStackText;`)(
    () => list, () => ({ font }));
  fit();
  for (let i = 0; i < 50; i++) fit();
  eq('unchanged stack states preserve fitted clamps', writes, 1);
  list.clientHeight = 250; fit();
  ps[0].clientWidth = 140; fit();
  card.offsetHeight = 80; fit();
  ps[0].textContent = 'Updated text'; fit();
  font = '16px sans-serif'; fit();
  eq('stack room, paragraph width, card size, text and font changes refit', writes, 6);
  ps = [paragraph()]; top = ps[0]; fit();
  eq('replacement paragraph receives its own clamp', writes, 7);
  top = null; fit();
  eq('changed top item refits', writes, 8);
  const saved = ps; ps = []; fit(); ps = saved; fit();
  eq('an emptied stack invalidates the fit', writes, 9);
  list.scrollHeight = 350;
  const beforeOverflow = writes; fit();
  eq('new overflow without a resized list invalidates the fit', writes > beforeOverflow, true);
  list.scrollHeight = 350; list.clientHeight = 200; top = ps[0];
  ps[0].scrollHeight = 50; item.offsetHeight = 150; fit();
  eq('overflow still clamps the top item and retains the tooltip', [writes > 9, ps[0].title], [true, ps[0].textContent]);
};
