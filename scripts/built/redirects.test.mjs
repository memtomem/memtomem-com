// Runs after `npm run build` (npm run test:built). The pages under public/ that forward
// moved doc URLs keep working only while their targets exist, and the combined
// configuration redirect routes a list of old section ids to the STM page, so each of
// those ids must still exist there. Renaming a heading drops its generated id unless
// the page keeps it as an explicit anchor.
// Scope: destinations and routed ids. It reads the two redirect forms the pages use and
// fails on any other, but it does not otherwise check the hand-written redirect script.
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

// The two redirect forms the pages use. Any other form fails the inventory test below
// instead of being checked only partly.
const SIMPLE = /location\.replace\("([^"]+)" \+ location\.hash\)/;
const ROUTED = /var stm = new Set\((\[[\s\S]*?\])\);[\s\S]*location\.replace\(\(stm\.has\(key\) \? "([^"]+)" : "([^"]+)"\) \+ location\.hash\)/;

const redirects = [];
const unsupported = [];
for (const file of await htmlFiles(path.join(root, 'public'))) {
  const page = fromHtml(await readFile(file, 'utf8'));
  const script = (select('script', page)?.children ?? []).map((node) => node.value ?? '').join('');
  if (!script.includes('location.replace')) continue;
  const source = path.relative(root, file);
  const refresh = select('meta[http-equiv="refresh"]', page);
  const fallback = refresh && String(refresh.properties.content).match(/^0;url=(\/[^?#\s]*\/)$/)?.[1];
  const routed = script.match(ROUTED);
  const simple = !routed && script.match(SIMPLE);
  if (!fallback || !(routed || simple)) { unsupported.push(source); continue; }
  redirects.push(routed
    ? { source, targets: [fallback, routed[2], routed[3]], routedIds: JSON.parse(routed[1]), routedTarget: routed[2] }
    : { source, targets: [fallback, simple[1]], routedIds: [] });
}

test('the public/ redirect pages were found and use a known form', () => {
  assert.deepEqual(unsupported, [], 'redirect pages whose location.replace or meta refresh this test cannot read; extend SIMPLE/ROUTED');
  // Four moved pages in each locale, two of them routing ids. Update these counts when a
  // redirect is added; a parse change that found none would otherwise pass every check below.
  assert.equal(redirects.length, 8, 'number of redirect pages under public/');
  assert.equal(redirects.filter((r) => r.routedIds.length).length, 2, 'number of redirect pages that route section ids');
});

// A target that is itself one of these redirect pages would loop or chain.
const redirectRoutes = new Set(redirects.map((r) => '/' + path.dirname(path.relative(path.join(root, 'public'), path.join(root, r.source))).split(path.sep).join('/') + '/'));

for (const r of redirects) {
  test(`${r.source}: every target page exists and is not a redirect`, async () => {
    for (const target of new Set(r.targets)) {
      assert.ok(!redirectRoutes.has(target), `${target} is a redirect page`);
      await assert.doesNotReject(tree(target), `${target} is not in dist/`);
    }
  });

  if (r.routedIds.length) {
    test(`${r.source}: every routed id exists on ${r.routedTarget}`, async () => {
      assert.ok(r.routedTarget);
      const have = await ids(r.routedTarget);
      assert.deepEqual(r.routedIds.filter((id) => !have.has(id)), []);
    });
  }
}
