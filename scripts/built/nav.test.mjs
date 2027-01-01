// Runs after `npm run build` (npm run test:built). Checks the product tabs and
// the per-tab sidebar in the built docs against src/data/site-nav.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fromHtml } from 'hast-util-from-html';
import { selectAll } from 'hast-util-select';
import { topics, topicSlugs } from '../../src/data/site-nav.mjs';

const root = process.cwd();
const locales = { en: '', ko: '/ko', 'zh-cn': '/zh-cn', ja: '/ja' };
const others = (locale) => Object.keys(locales).filter((id) => id !== locale);
const entries = topicSlugs();
const route = (locale, slug) => `${locales[locale]}/${slug}/`;

const pages = new Map();
async function page(locale, slug) {
  const key = slug ? route(locale, slug) : `${locales[locale]}/`;
  if (!pages.has(key)) pages.set(key, fromHtml(await readFile(path.join(root, 'dist', key, 'index.html'), 'utf8')));
  return pages.get(key);
}

const jaTitlePhrases = {
  ltm: ['Claude Code で', '残した', '決定事項を', 'Codex で', '探せます'],
  stm: ['エージェントに', '必要な', '部分だけを', '渡す'],
};
const text = (node) => node.type === 'text' ? node.value : (node.children ?? []).map(text).join('');
const hrefs = (nodes) => nodes.map((el) => decodeURI(String(el.properties.href)));
const sidebarLinks = (tree) => hrefs(selectAll('#starlight__sidebar ul.top-level a[href]', tree));
const currentTabs = (tree, placement) => hrefs(selectAll(`nav.product-switch--${placement} a[aria-current="true"]`, tree));
const tabLinks = (tree, placement) => hrefs(selectAll(`nav.product-switch--${placement} a[href]`, tree));

// Coverage of the docs inventory is check:docs's job; here the nav must not repeat a page.
test('no document is listed twice', () => {
  assert.equal(entries.length, new Set(entries.map((entry) => entry.slug)).size);
});

for (const locale of Object.keys(locales)) {
  const order = ['ltm', 'stm', 's1ops', 'developers', 'guides/quickstart'].map(slug => route(locale, slug));
  test(`${locale}: use cases stay under Guides`, async () => {
    const tree = await page(locale, 'guides/quickstart');
    const group = selectAll('#starlight__sidebar details', tree).find(el =>
      selectAll('summary span', el).some(span => span.children[0]?.value === { en: 'Use Cases', ko: '활용 사례', 'zh-cn': '使用场景', ja: '活用例' }[locale]));
    assert.ok(group);
    assert.deepEqual(hrefs(selectAll('a[href]', group)), ['vibe-coding', 'langgraph', 'hermes-agent', 'large-tool-output', 'shared-memory', 's1ops'].map(slug => route(locale, 'use-cases/' + slug)));
  });

  test(`${locale}: each tab's sidebar lists exactly that tab's documents, and the tabs cover all of them`, async () => {
    const union = new Set();
    for (const topic of topics) {
      const own = entries.filter((entry) => entry.topic === topic.id);
      const expected = own.map((entry) => route(locale, entry.slug));
      const links = sidebarLinks(await page(locale, own[0].slug));
      assert.deepEqual(links, expected, `${locale} ${topic.id} sidebar`);
      for (const link of links) union.add(link);
    }
    assert.deepEqual([...union].sort(), entries.map((entry) => route(locale, entry.slug)).sort());
  });

  test(`${locale}: every document marks exactly its own tab, in the header and in the mobile menu`, async () => {
    for (const { slug, topic } of entries) {
      const tree = await page(locale, slug);
      const tabLink = route(locale, topic === 'guides' ? 'guides/quickstart' : topic);
      for (const placement of ['header', 'sidebar']) {
        assert.deepEqual(tabLinks(tree, placement), order, `${locale} ${slug} ${placement} tabs`);
        assert.deepEqual(currentTabs(tree, placement), [tabLink], `${locale} ${slug} ${placement} current tab`);
      }
    }
  });

  test(`${locale}: handoff simulation and real project instructions stay connected`, async () => {
    const demo = route(locale, 'ltm') + '#handoff';
    const practice = route(locale, 'use-cases/vibe-coding') + '#first-handoff';
    const workflow = route(locale, 'ltm/project-workflows') + '#agent-commands';
    const tree = await page(locale, 'ltm');
    assert.ok(hrefs(selectAll('.hero-actions a', await page(locale, ''))).includes(demo));
    assert.ok(hrefs(selectAll('#handoff a', tree)).includes(practice));
    assert.ok(hrefs(selectAll('a', await page(locale, 'guides/quickstart'))).includes(practice));
    assert.ok(hrefs(selectAll('a', await page(locale, 'use-cases/vibe-coding'))).includes(workflow));
    assert.equal(selectAll('#handoff select option', tree).length, 6);
    assert.deepEqual(selectAll('#handoff .command code', tree).map(c => c.children[0].value), [
      '/memtomem:handoff save to codex-cli', '$memtomem:memtomem-brief', '$memtomem:memtomem-handoff resume', '$memtomem:memtomem-harvest',
    ]);
    const guide = await page(locale, 'ltm/project-workflows');
    const commands = selectAll('details button[data-code]', guide).map(b => b.properties.dataCode);
    for (const [prefix, target] of [['/memtomem:', 'claude-code'], ['$memtomem:memtomem-', 'codex-cli'], ['/memtomem-', 'opencode']]) {
      for (const op of ['handoff save to ' + target, 'brief', 'handoff resume', 'harvest']) {
        assert.ok(commands.includes(prefix + op), prefix + op);
      }
    }
  });

  for (const id of ['ltm', 'stm']) {
    test(`${locale}: ${id} preview, navigation and guides`, async () => {
      const tree = await page(locale, id);
      const here = route(locale, id);
      const other = others(locale).map((alt) => route(alt, id));
      for (const place of ['header', 'sidebar', 'landing']) {
        assert.deepEqual(tabLinks(tree, place), order);
        assert.deepEqual(currentTabs(tree, place), [here]);
      }
      assert.deepEqual(hrefs(selectAll('a.footer-lang', tree)), other);
      assert.deepEqual(hrefs(selectAll('link[rel="canonical"]', tree)), ['https://memtomem.com' + here]);
      for (const alt of other) assert.ok(hrefs(selectAll('link[rel="alternate"]', tree)).includes('https://memtomem.com' + alt));
      assert.equal(selectAll('h1#_top', tree).length, 1);
      const [h1] = selectAll('h1#_top', tree);
      const heading = text(h1).replaceAll('\u00A0', ' ');
      const name = id.toUpperCase() + ' · ' + heading;
      assert.deepEqual(selectAll('head > title', tree).map(text), [name + ' | memtomem']);
      assert.deepEqual(selectAll('meta[property="og:title"]', tree).map((meta) => meta.properties.content), [name]);
      if (locale === 'ja') {
        // Each phrase stays on one line where auto-phrase is unsupported (src/lib/memory-products.ts).
        const spans = selectAll('span.nowrap', h1);
        assert.deepEqual(spans.map((span) => text(span).replaceAll('\u00A0', ' ')), jaTitlePhrases[id]);
        assert.ok(spans.every((span) => span.children.every((node) => node.type === 'text')));
        assert.ok(h1.children.every((node) => node.type === 'element' ? spans.includes(node) : node.type === 'text' && node.value === ' '));
        assert.equal(heading, id === 'ltm' ? 'Claude Code で残した決定事項を Codex で探せます' : 'エージェントに必要な部分だけを渡す');
      }
      assert.equal(selectAll('#preview input[type=radio]', tree).length, 3);
      assert.equal(selectAll('#preview input[checked]', tree).length, 1);
      assert.equal(selectAll('button[data-copy="commands"]', tree).length, 1);
      const commands = selectAll('code#commands', tree)[0].children[0].value;
      assert.ok(commands.includes(id === 'ltm' ? 'mm search "release smoke tests"' : 'mms try'));
      const links = hrefs(selectAll('.memory a', tree));
      for (const slug of [id + '/overview', ...(id === 'ltm' ? ['guides/quickstart', 'use-cases/vibe-coding'] : ['stm/first-proxy', 'use-cases/large-tool-output'])]) {
        assert.ok(links.includes(route(locale, slug)), slug);
      }
    });
  }

  test(`${locale}: the product page keeps the locale, demo and active tab across layouts`, async () => {
    const tree = await page(locale, 's1ops');
    const product = route(locale, 's1ops');
    assert.ok(hrefs(selectAll('.s1ops a', tree)).includes(route(locale, 'developers/s1ops')));
    const other = others(locale).map((alt) => route(alt, 's1ops'));
    // The demo and Workbench have English and Korean UIs only.
    const appLang = locale === 'ko' ? 'ko' : 'en';
    for (const placement of ['header', 'sidebar', 'landing']) {
      assert.deepEqual(currentTabs(tree, placement), [product]);
      assert.deepEqual(tabLinks(await page(locale, ''), placement), order);
      assert.deepEqual(tabLinks(tree, placement), order);
    }
    assert.deepEqual(hrefs(selectAll('a.footer-lang', tree)), other);
    const titles = selectAll('h1#_top', tree);
    assert.equal(titles.length, 1);
    assert.match(titles[0].children[0].value, /System 1.*LLMOps|LLMOps.*System 1/);
    assert.deepEqual(selectAll('.comparison h3', tree).map((el) => el.children[0].value), ['System 1', 'System 2']);
    assert.equal(selectAll(`a[href="https://memtomem.github.io/s1ops/?lang=${appLang}"][hreflang="${appLang}"]`, tree).length, 2);
    assert.equal(selectAll('input[name="policy"]', tree).length, 3);
    assert.deepEqual(selectAll('[data-route]', tree).map(el => String(el.properties.dataRoute)), ['65', '80', '95']);
    assert.equal(selectAll('.capacity', tree).length, 3);
    assert.ok(hrefs(selectAll('.s1ops a', tree)).includes(route(locale, 'developers/s1ops/examples')));
    assert.equal(selectAll('.setup bdi', tree)[0].children.map(n => n.value).join(''), `http://127.0.0.1:28765/?lang=${appLang}`);
    const commands = selectAll('.setup code', tree).map(el => el.children.map(n => n.value).join(''));
    assert.ok(commands.includes('python -m pip install s1ops==0.23.0'));
    assert.ok(hrefs(selectAll('.setup a', tree)).includes('https://github.com/memtomem/s1ops/releases/tag/v0.23.0'));
    assert.ok(commands.includes('docker run --rm -p 127.0.0.1:28765:8765 ghcr.io/memtomem/s1ops-community:0.23.0'));
    assert.deepEqual(hrefs(selectAll('link[rel="canonical"]', tree)), ['https://memtomem.com' + product]);
    for (const alt of other) assert.ok(hrefs(selectAll('link[rel="alternate"]', tree)).includes('https://memtomem.com' + alt));
  });

  test(`${locale}: previous/next follow the tab's sidebar order and stop at its edges`, async () => {
    for (const topic of topics) {
      const order = entries.filter((entry) => entry.topic === topic.id).map((entry) => entry.slug);
      for (const [index, slug] of order.entries()) {
        const tree = await page(locale, slug);
        const expected = {
          prev: index > 0 ? [route(locale, order[index - 1])] : [],
          next: index < order.length - 1 ? [route(locale, order[index + 1])] : [],
        };
        for (const rel of ['prev', 'next']) {
          assert.deepEqual(hrefs(selectAll(`.pagination-links a[rel="${rel}"]`, tree)), expected[rel], `${locale} ${slug} ${rel}`);
        }
      }
    }
  });
}

test('the sitemap lists the landing pages and every document in every locale', async () => {
  const xml = fromHtml(await readFile(path.join(root, 'dist/sitemap-0.xml'), 'utf8'));
  const urls = selectAll('loc', xml).map((el) => el.children.map((c) => c.value).join('')).sort();
  const expected = [...Object.values(locales).map((base) => `https://memtomem.com${base}/`),
    ...Object.keys(locales).flatMap((locale) => ['ltm', 'stm', 's1ops', ...entries.map(e => e.slug)].map(slug => `https://memtomem.com${encodeURI(route(locale, slug))}`))].sort();
  assert.deepEqual(urls, expected);
});
