// Runs after `npm run build` (npm run test:built): the fixtures are the built
// landing pages. Build output is whitespace-compressed, so every mutation is
// applied to the parsed tree and serialized again rather than edited as text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fromHtml } from 'hast-util-from-html';
import { selectAll } from 'hast-util-select';
import { toHtml } from 'hast-util-to-html';
import { checkLanding } from '../check-built-landing.mjs';

const root = process.cwd();
const contract = JSON.parse(await readFile(path.join(root, 'src/data/docs-contract.json'), 'utf8'));
const built = {
  en: await readFile(path.join(root, 'dist/index.html'), 'utf8'),
  ko: await readFile(path.join(root, 'dist/ko/index.html'), 'utf8'),
};
const route = contract.guides.landingPluginInstall.prerequisiteRoute;

/** Parse the built page, let `change` edit the tree, and serialize it again. */
function page(locale, change = () => {}) {
  const tree = fromHtml(built[locale]);
  change(tree);
  return toHtml(tree);
}

function one(tree, selector) {
  const found = selectAll(selector, tree);
  assert.equal(found.length, 1, `mutation target ${selector} matched ${found.length} elements`);
  return found[0];
}

function parentOf(tree, node) {
  const parent = selectAll('*', tree).find((el) => el.children.includes(node))
    ?? (tree.children.includes(node) ? tree : null);
  assert.ok(parent, 'mutation target has no parent');
  return parent;
}

function detach(tree, node) {
  const parent = parentOf(tree, node);
  parent.children.splice(parent.children.indexOf(node), 1);
}

const fragment = (html) => fromHtml(html, { fragment: true }).children[0];
const setText = (el, value) => { el.children = [{ type: 'text', value }]; };
const tierSteps = (tree, panel) => selectAll(`#${panel} .install-steps code`, tree)
  .filter((el) => el.children[0]?.value === contract.guides.landingPluginInstall.tierCommand);
const panelLink = (tree, panel) => one(tree, `#${panel} a[href]`);

for (const locale of ['en', 'ko']) {
  test(`built landing check accepts the ${locale} landing`, () => {
    assert.deepEqual(checkLanding(page(locale), locale, contract), []);
  });
}

for (const [name, locale, change, expected] of [
  ['a suffixed command', 'en',
    (t) => setText(one(t, '#install-codex-plugin'), 'codex plugin add memtomem@memtomem-x'),
    /#install-codex-plugin is "codex plugin add memtomem@memtomem-x"/],
  ['a command moved outside its panel', 'ko',
    (t) => { const code = one(t, '#install-codex-plugin'); detach(t, code); one(t, 'main').children.push(code); },
    /expected one <code id="install-codex-plugin"> in #install-panel-codex, found 0 \(page 1\)/],
  ['swapped command rows', 'en',
    (t) => {
      const claude = one(t, '#install-claude-plugin');
      const codex = one(t, '#install-codex-plugin');
      const [a, b] = [parentOf(t, claude), parentOf(t, codex)];
      a.children[a.children.indexOf(claude)] = codex;
      b.children[b.children.indexOf(codex)] = claude;
    },
    /expected one <code id="install-claude-plugin"> in #install-panel-claude, found 0 \(page 1\)/],
  ['a missing command id', 'en',
    (t) => { delete one(t, '#install-claude-plugin').properties.id; },
    /expected one <code id="install-claude-plugin"> in #install-panel-claude, found 0 \(page 0\)/],
  ['a changed tier scope in one place', 'ko',
    (t) => setText(tierSteps(t, 'install-panel-claude')[0], 'mm mem init --scope project_shared'),
    /#install-panel-claude must show mm mem init --scope project_local in its steps; found mm mem init --scope project_shared \| mm mem init --scope project_local/],
  ['a tier step with a changed scope and extra spaces', 'en',
    (t) => setText(tierSteps(t, 'install-panel-claude')[0], 'mm  mem init --scope project_shared'),
    /#install-panel-claude must show mm mem init --scope project_local in its steps; found mm  mem init --scope project_shared/],
  ['a tier step removed while the note keeps it', 'en',
    (t) => {
      const code = tierSteps(t, 'install-panel-claude')[0];
      const steps = parentOf(t, code);
      const index = steps.children.indexOf(code);
      assert.ok(steps.children[index - 1]?.properties?.className?.includes('step-sep'));
      steps.children.splice(index - 1, 2);
    },
    /#install-panel-claude must show mm mem init --scope project_local in its steps; found mm mem init --scope project_local$/],
  ['a panel without its tab label', 'en',
    (t) => { delete one(t, '#install-panel-codex').properties.dataTabLabel; },
    /#install-panel-codex must be a direct child of \[data-install-tabs\] with a data-tab-label/],
  ['a panel wrapped in another element', 'ko',
    (t) => {
      const panel = one(t, '#install-panel-codex');
      const parent = parentOf(t, panel);
      parent.children[parent.children.indexOf(panel)] = { ...fragment('<div class="wrap"></div>'), children: [panel] };
    },
    /#install-panel-codex must be a direct child of \[data-install-tabs\] with a data-tab-label/],
  ['a link to the other locale', 'en',
    (t) => { panelLink(t, 'install-panel-claude').properties.href = `/ko${route.en}`; },
    /#install-panel-claude needs exactly one link, to \/ltm\/project-workflows\/#before-you-start; found \/ko\/ltm/],
  ['a Codex link to another route', 'ko',
    (t) => { panelLink(t, 'install-panel-codex').properties.href = '/ko/guides/quickstart/'; },
    /#install-panel-codex needs exactly one link, to \/ko\/ltm\/project-workflows\/#시작하기-전에; found \/ko\/guides\/quickstart\//],
  ['an extra link in a panel', 'en',
    (t) => { const link = panelLink(t, 'install-panel-claude'); const steps = parentOf(t, link); steps.children.splice(steps.children.indexOf(link), 0, fragment('<a href="/guides/quickstart/">Quick Start</a>')); },
    /#install-panel-claude needs exactly one link/],
  ['a task route with no link', 'en',
    (t) => { for (const link of selectAll('a[href="/guides/troubleshooting/"]', t)) detach(t, link); },
    /en: no landing body or footer link to \/guides\/troubleshooting\/$/],
  ['a task route linked only from the header', 'ko',
    (t) => {
      for (const link of selectAll('main a[href="/ko/stm/first-proxy/"], footer a[href="/ko/stm/first-proxy/"]', t)) detach(t, link);
      one(t, 'header').children.push(fragment('<a href="/ko/stm/first-proxy/">STM</a>'));
    },
    /ko: no landing body or footer link to \/ko\/stm\/first-proxy\/$/],
  ['a stale Core version in the footer', 'en',
    (t) => { const bottom = one(t, '.footer-bottom'); setText(bottom, bottom.children[0].value.replace(`memtomem v${contract.core.version}`, 'memtomem v0.0.1')); },
    /en: footer must read "DAPADA Inc\. — Apache 2\.0 · memtomem v/],
  ['a Core version with an extra digit in the footer', 'ko',
    (t) => { const bottom = one(t, '.footer-bottom'); setText(bottom, bottom.children[0].value.replace(`memtomem v${contract.core.version}`, `memtomem v${contract.core.version}0`)); },
    /ko: footer must read "DAPADA Inc\. — Apache 2\.0 · memtomem v/],
  ['an STM version with an extra digit in the footer', 'en',
    (t) => { const bottom = one(t, '.footer-bottom'); setText(bottom, bottom.children[0].value.replace(`memtomem-stm v${contract.stm.version}`, `memtomem-stm v${contract.stm.version}0`)); },
    /en: footer must read "DAPADA Inc\. — Apache 2\.0 · memtomem v/],
  ['a stale STM version in the footer', 'ko',
    (t) => { const bottom = one(t, '.footer-bottom'); setText(bottom, bottom.children[0].value.replace(`memtomem-stm v${contract.stm.version}`, 'memtomem-stm v0.0.1')); },
    /ko: footer must read "DAPADA Inc\. — Apache 2\.0 · memtomem v/],
  ['a second version label after a nonbreaking space', 'ko',
    (t) => { const bottom = one(t, '.footer-bottom'); setText(bottom, `${bottom.children[0].value} · memtomem\u00a0v0.0.1`); },
    /ko: footer must read /],
  ['a footer line split across two footers', 'en',
    (t) => { const footer = one(t, 'footer'); parentOf(t, footer).children.push(fragment('<footer><div class="footer-bottom">x</div></footer>')); },
    /en: footer must read .*found 2 footer\(s\)/],
  ['a title with the docs suffix', 'en',
    (t) => { const title = one(t, 'title'); setText(title, `${title.children[0].value} | memtomem`); },
    /en: expected one <title> without a " \| " suffix/],
  ['a second canonical link', 'ko',
    (t) => { one(t, 'head').children.push(fragment('<link rel="canonical" href="https://memtomem.com/ko/">')); },
    /ko: expected one canonical to https:\/\/memtomem\.com\/ko\/; found https:\/\/memtomem\.com\/ko\/, https:\/\/memtomem\.com\/ko\/$/],
  ['a missing hreflang link', 'en',
    (t) => detach(t, one(t, 'link[rel="alternate"][hreflang="ko"]')),
    /en: expected one hreflang ko to https:\/\/memtomem\.com\/ko\/; found none$/],
  ['an h1 without the skip-link id', 'ko',
    (t) => { delete one(t, 'h1').properties.id; },
    /ko: expected one h1#_top; found h1#$/],
  ['a second h1', 'en',
    (t) => { one(t, '.landing').children.push(fragment('<h1>Again</h1>')); },
    /en: expected one h1#_top; found h1#_top, h1#$/],
  ['a skip link to another fragment', 'en',
    (t) => { one(t, 'a.sl-skip-link').properties.href = '#install'; },
    /en: expected one skip link to #_top; found #install$/],
  ['a missing skip link', 'ko',
    (t) => detach(t, one(t, 'a.sl-skip-link')),
    /ko: expected one skip link to #_top; found none$/],
  ['a footer without the plain language link', 'ko',
    (t) => detach(t, one(t, 'footer a[hreflang="en"]')),
    /ko: footer needs one plain link to \/ \(hreflang en\); found none$/],
  ['a language link to the same locale', 'en',
    (t) => { one(t, 'footer a[hreflang="ko"]').properties.href = '/'; },
    /en: footer needs one plain link to \/ko\/ \(hreflang ko\); found \/$/],
  ['a canonical link moved into the body', 'en',
    (t) => { const link = one(t, 'link[rel="canonical"]'); detach(t, link); one(t, '.landing').children.push(link); },
    /en: expected one canonical to https:\/\/memtomem\.com\/; found none$/],
  ['an earlier element with the skip-link id', 'ko',
    (t) => { one(t, '.landing').children.unshift(fragment('<div id="_top"></div>')); },
    /ko: expected #_top only on the h1; found div, h1$/],
  ['a stale JSON-LD softwareVersion', 'en',
    (t) => { const ld = one(t, 'script[type="application/ld+json"]'); setText(ld, ld.children[0].value.replace(`"softwareVersion":"${contract.core.version}"`, '"softwareVersion":"0.0.1"')); },
    /en: JSON-LD needs one SoftwareApplication with softwareVersion .*; found 0\.0\.1$/],
  ['unparsable JSON-LD', 'ko',
    (t) => { const ld = one(t, 'script[type="application/ld+json"]'); setText(ld, ld.children[0].value.slice(0, -1)); },
    /ko: JSON-LD needs one SoftwareApplication with softwareVersion .*; found none$/],
]) {
  test(`built landing check rejects ${name}`, () => {
    const errors = checkLanding(page(locale, change), locale, contract);
    assert.ok(errors.some((e) => expected.test(e)), errors.join('\n') || 'no errors');
  });
}

for (const [name, locale, change] of [
  ['panel attributes in another order', 'en',
    (t) => { const panel = one(t, '#install-panel-claude'); panel.properties = Object.fromEntries(Object.entries(panel.properties).reverse()); }],
  ['a percent-encoded Korean fragment', 'ko',
    (t) => { const links = selectAll(`a[href="${route.ko}"]`, t); assert.ok(links.length > 0); for (const link of links) link.properties.href = encodeURI(route.ko); }],
  ['an anchor without href in a panel', 'en',
    (t) => { const link = panelLink(t, 'install-panel-claude'); const steps = parentOf(t, link); steps.children.splice(steps.children.indexOf(link), 0, fragment('<a id="setup-note"></a>')); }],
  ['a task route linked only from the footer', 'en',
    (t) => {
      const all = selectAll('a[href="/guides/quickstart/"]', t);
      const inFooter = selectAll('footer a[href="/guides/quickstart/"]', t);
      assert.ok(inFooter.length === 1 && all.length > 1);
      for (const link of all.filter((el) => !inFooter.includes(el))) detach(t, link);
      assert.equal(selectAll('a[href="/guides/quickstart/"]', t).length, 1);
    }],
]) {
  test(`built landing check accepts ${name}`, () => {
    assert.deepEqual(checkLanding(page(locale, change), locale, contract), []);
  });
}

// The rendered h1 is the landing headline the link-preview cards must match
// (scripts/og-image.test.mjs compares the cards with hero.titleHtml). Both sides
// are parsed and compared as text, with <br> read as a space.
function headline(nodes) {
  const flatten = (node) => node.type === 'text' ? node.value
    : node.type === 'element' && node.tagName === 'br' ? ' '
      : (node.children ?? []).map(flatten).join('');
  return nodes.map(flatten).join('').replace(/\s+/g, ' ').trim();
}
const copyHeadline = (html) => headline(fromHtml(html, { fragment: true }).children);

test('headline text decodes references and reads <br> as a space on both sides', () => {
  const rendered = selectAll('h1', fromHtml('<h1>Long &#x26; Short<br><em>Term</em></h1>'))[0];
  assert.equal(headline(rendered.children), copyHeadline('Long &amp; Short<br><em>Term</em>'));
  assert.notEqual(copyHeadline('Long &amp; Short'), copyHeadline('Long Short'));
});

for (const locale of ['en', 'ko']) {
  test(`${locale} landing renders one h1 with the hero.titleHtml text`, async () => {
    const copy = JSON.parse(await readFile(path.join(root, `src/content/landing/${locale}.json`), 'utf8'));
    const headings = selectAll('h1', fromHtml(built[locale]));
    assert.equal(headings.length, 1);
    assert.equal(headline(headings[0].children), copyHeadline(copy.hero.titleHtml));
  });
}
