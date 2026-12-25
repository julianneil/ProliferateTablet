import fs from 'node:fs';
import path from 'node:path';

export default async ({ eq, root }) => {
  const source = fs.readFileSync(path.join(root, 'bridge/web/app/table/watch.js'), 'utf8');
  const draw = source.slice(source.indexOf('  function drawCaps() {'), source.indexOf('  // R18 finish: when the panel'));
  let writes = 0, fits = 0;
  const box = { set innerHTML(value) { writes++; } };
  const ctx = { me: 'Your AI' }, caps = [{ html: 'Plays Forest', why: 'Land for the turn', kind: 'land' }];
  const render = new Function('capBox', 'ctx', 'caps', 'esc', 'icon', 'KIND', 'fitCaps',
    `let capHtml = ''; ${draw} return drawCaps;`)(box, ctx, caps, s => s, () => '', { land: 'Land' }, () => fits++);
  render();
  for (let i = 0; i < 50; i++) render();
  eq('unchanged watch states preserve caption nodes and avoid forced fitting', [writes, fits], [1, 1]);
  caps[0].why = 'Another reason'; render();
  ctx.me = 'Another AI'; render();
  caps.length = 0; render();
  eq('changed caption, watched seat and empty state still render', [writes, fits], [4, 4]);
};
