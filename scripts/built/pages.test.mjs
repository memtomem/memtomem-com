// Runs after `npm run build` (npm run test:built). Checks what every page gets besides its
// content: fonts, structured data and the Markdown copy, plus the shared 404 page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fromHtml } from 'hast-util-from-html';
import { selectAll } from 'hast-util-select';
import { topicSlugs } from '../../src/data/site-nav.mjs';

const dist = path.join(process.cwd(), 'dist');
const read = (file) => readFile(path.join(dist, file), 'utf8');
const locales = { en: '', ko: 'ko/', 'zh-cn': 'zh-cn/', ja: 'ja/' };
const slugs = topicSlugs().map(({ slug }) => slug);
const text = (node) => node.type === 'text' ? node.value : (node.children ?? []).map(text).join('');
const graph = (tree) => {
  const scripts = selectAll('script[type="application/ld+json"]', tree);
  assert.equal(scripts.length, 1);
  return JSON.parse(text(scripts[0]))['@graph'];
};
const outsideCode = (markdown) => markdown.replace(/^[ \t]*(`{3,}|~{3,})[\s\S]*?^[ \t]*\1[ \t]*$/gm, '').replace(/`[^`\n]*`/g, '');

for (const [locale, base] of Object.entries(locales)) {
  test(`${locale}: every document has a Markdown copy, linked from its page`, async () => {
    for (const slug of slugs) {
      const tree = fromHtml(await read(`${base}${slug}/index.html`));
      const href = `/${base}${slug}.md`;
      assert.deepEqual(selectAll('link[rel="alternate"][type="text/markdown"]', tree).map((el) => el.properties.href), [href]);
      const buttons = selectAll('button[data-copy-markdown]', tree);
      assert.deepEqual(buttons.map((el) => el.properties.dataCopyMarkdown), [href]);
      assert.equal(buttons[0].properties.hidden, true, 'the button needs JavaScript, so it ships hidden');
      const markdown = await read(href.slice(1));
      assert.equal(markdown.split('\n')[0], `# ${text(selectAll('h1#_top', tree)[0])}`);
      assert.ok(markdown.includes(`Source: https://memtomem.com/${base}${slug}/\n`));
      assert.doesNotMatch(outsideCode(markdown), /^import |<\/?(?:Tabs|TabItem|svg|figure)\b|<a id=|\]\(\//m, `${href} keeps site-only markup`);
    }
  });

  test(`${locale}: documents and product pages carry structured data`, async () => {
    for (const slug of slugs) {
      const [article, trail] = graph(fromHtml(await read(`${base}${slug}/index.html`)));
      assert.equal(article['@type'], 'TechArticle');
      assert.equal(article.url, `https://memtomem.com/${base}${slug}/`);
      assert.equal(trail['@type'], 'BreadcrumbList');
      assert.equal(trail.itemListElement.at(-1).item, article.url);
      assert.ok(trail.itemListElement.every((crumb) => crumb.name && crumb.item));
    }
    for (const [slug, name] of [['ltm', 'memtomem'], ['stm', 'memtomem-stm'], ['s1ops', 's1ops']]) {
      const [app] = graph(fromHtml(await read(`${base}${slug}/index.html`)));
      assert.equal(app['@type'], 'SoftwareApplication');
      assert.equal(app.name, name);
      assert.match(app.softwareVersion, /^\d+\.\d+\.\d+$/);
    }
  });

  test(`${locale}: the page preloads the Latin font, and only Korean pages load the Korean subset`, async () => {
    for (const page of ['index.html', 'ltm/index.html', 'guides/quickstart/index.html']) {
      const tree = fromHtml(await read(base + page));
      const fonts = selectAll('link[rel="preload"][as="font"]', tree).map((el) => String(el.properties.href));
      assert.equal(fonts.length, 1);
      // The preload only helps if it names the very file the stylesheet asks for.
      const sheets = selectAll('link[rel="stylesheet"]', tree).map((el) => String(el.properties.href));
      const css = (await Promise.all(sheets.map((href) => read(href.slice(1))))).join('\n');
      assert.ok(css.includes(path.basename(fonts[0])));
      assert.equal(/subset\.0\./.test(css), locale === 'ko');
    }
  });
}

test('llms.txt lists the Markdown copy of every English document', async () => {
  const index = await read('llms.txt');
  for (const slug of slugs) assert.ok(index.includes(`(https://memtomem.com/${slug}.md)`), slug);
});

test('the 404 page answers in every locale and claims no address of its own', async () => {
  const tree = fromHtml(await read('404.html'));
  const sections = selectAll('.missing [data-locale]', tree);
  assert.deepEqual(sections.map((el) => el.properties.dataLocale), Object.keys(locales));
  assert.deepEqual(sections.filter((el) => !el.properties.hidden).map((el) => el.properties.dataLocale), ['en']);
  assert.equal(selectAll('h1#_top', tree).length, 1);
  assert.equal(selectAll('link[rel="canonical"], link[hreflang]', tree).length, 0);
  assert.deepEqual(selectAll('meta[name="robots"]', tree).map((el) => el.properties.content), ['noindex']);
});
