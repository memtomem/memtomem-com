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
const locales = { en: '', ko: '/ko' };
const entries = topicSlugs();
const route = (locale, slug) => `${locales[locale]}/${slug}/`;

const pages = new Map();
async function page(locale, slug) {
  const key = route(locale, slug);
  if (!pages.has(key)) pages.set(key, fromHtml(await readFile(path.join(root, 'dist', key, 'index.html'), 'utf8')));
  return pages.get(key);
}

const hrefs = (nodes) => nodes.map((el) => decodeURI(String(el.properties.href)));
const sidebarLinks = (tree) => hrefs(selectAll('#starlight__sidebar ul.top-level a[href]', tree));
const currentTabs = (tree, placement) => hrefs(selectAll(`nav.product-switch--${placement} a[aria-current="true"]`, tree));
const tabLinks = (tree, placement) => hrefs(selectAll(`nav.product-switch--${placement} a[href]`, tree));

// Coverage of the docs inventory is check:docs's job; here the nav must not repeat a page.
test('no document is listed twice', () => {
  assert.equal(entries.length, new Set(entries.map((entry) => entry.slug)).size);
});

for (const locale of Object.keys(locales)) {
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
      const tabLink = route(locale, topics.find((t) => t.id === topic).link.slice(1, -1));
      for (const placement of ['header', 'sidebar']) {
        assert.deepEqual(tabLinks(tree, placement), topics.map((t) => route(locale, t.link.slice(1, -1))), `${locale} ${slug} ${placement} tabs`);
        assert.deepEqual(currentTabs(tree, placement), [tabLink], `${locale} ${slug} ${placement} current tab`);
      }
    }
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

test('the sitemap lists the landing pages and every document in both locales', async () => {
  const xml = fromHtml(await readFile(path.join(root, 'dist/sitemap-0.xml'), 'utf8'));
  const urls = selectAll('loc', xml).map((el) => el.children.map((c) => c.value).join('')).sort();
  const expected = ['https://memtomem.com/', 'https://memtomem.com/ko/',
    ...Object.keys(locales).flatMap((locale) => entries.map((entry) => `https://memtomem.com${encodeURI(route(locale, entry.slug))}`))].sort();
  assert.deepEqual(urls, expected);
});
