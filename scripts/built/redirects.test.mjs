// Runs after `npm run build` (npm run test:built). The pages under public/ that forward
// moved doc URLs keep working only while their targets exist, and the combined
// configuration redirect routes a list of old section ids to the STM page, so each of
// those ids must still exist there. Renaming a heading drops its generated id unless
// the page keeps it as an explicit anchor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fromHtml } from 'hast-util-from-html';
import { select, selectAll } from 'hast-util-select';

const root = process.cwd();
const dist = path.join(root, 'dist');

async function htmlFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await htmlFiles(full));
    else if (entry.name === 'index.html') out.push(full);
  }
  return out;
}

const trees = new Map();
async function tree(route) {
  if (!trees.has(route)) trees.set(route, fromHtml(await readFile(path.join(dist, route, 'index.html'), 'utf8')));
  return trees.get(route);
}
const ids = async (route) => new Set(selectAll('[id]', await tree(route)).map((el) => String(el.properties.id)));

const redirects = [];
for (const file of await htmlFiles(path.join(root, 'public'))) {
  const page = fromHtml(await readFile(file, 'utf8'));
  const script = (select('script', page)?.children ?? []).map((node) => node.value ?? '').join('');
  const refresh = select('meta[http-equiv="refresh"]', page);
  if (!script.includes('location.replace') || !refresh) continue;
  const fallback = String(refresh.properties.content).split('url=')[1];
  const set = script.match(/new Set\((\[[\s\S]*?\])\)/);
  const routed = script.match(/\?\s*"([^"]+)"\s*:/);
  redirects.push({
    source: path.relative(root, file),
    targets: [...new Set([fallback, ...[...script.matchAll(/"(\/[^"]*\/)"/g)].map((m) => m[1])])],
    routedIds: set ? JSON.parse(set[1]) : [],
    routedTarget: routed?.[1],
  });
}

test('the public/ redirect pages were found', () => {
  // Four moved pages in each locale; a parse change that found none would pass every check below.
  assert.equal(redirects.length, 8);
  assert.equal(redirects.filter((r) => r.routedIds.length).length, 2);
});

for (const r of redirects) {
  test(`${r.source}: every target page exists`, async () => {
    for (const target of r.targets) await assert.doesNotReject(tree(target), `${target} is not in dist/`);
  });

  if (r.routedIds.length) {
    test(`${r.source}: every routed id exists on ${r.routedTarget}`, async () => {
      assert.ok(r.routedTarget);
      const have = await ids(r.routedTarget);
      assert.deepEqual(r.routedIds.filter((id) => !have.has(id)), []);
    });
  }
}
