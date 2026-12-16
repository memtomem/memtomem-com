// The landing copy is the only part of the landing that differs between locales.
// These tests keep the files structurally interchangeable: same keys, same
// inline markup, and the same literal code in every *Html field.
//
// Every *Html check reads one parsed tree. The components render the raw string
// with set:html, so a field must also serialize back to exactly itself: that
// rejects markup the parser would repair or rename (a stray </li> that would close
// the component's element, an upper-case <CODE>), so the tree checked here is the
// markup the page gets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fromHtml } from 'hast-util-from-html';
import { toHtml } from 'hast-util-to-html';
import { landingSchema } from '../src/lib/landing-schema.ts';

const root = process.cwd();
const copy = {
  en: JSON.parse(await readFile(path.join(root, 'src/content/landing/en.json'), 'utf8')),
  ko: JSON.parse(await readFile(path.join(root, 'src/content/landing/ko.json'), 'utf8')),
  'zh-cn': JSON.parse(await readFile(path.join(root, 'src/content/landing/zh-cn.json'), 'utf8')),
  ja: JSON.parse(await readFile(path.join(root, 'src/content/landing/ja.json'), 'utf8')),
};

/** Every leaf of a copy object as [path, value]. */
function leaves(value, at = '') {
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, child]) => leaves(child, at ? `${at}.${key}` : key));
  }
  return [[at, value]];
}

const htmlLeaves = (locale) => leaves(copy[locale]).filter(([at]) => /Html$/.test(at));
const parse = (html) => fromHtml(html, { fragment: true });

function elements(node, found = []) {
  if (node.type === 'element') found.push(node);
  for (const child of node.children ?? []) elements(child, found);
  return found;
}

const textOf = (node) => node.type === 'text' ? node.value : (node.children ?? []).map(textOf).join('');

// Copy may carry inline formatting only. Ids, links and behavioral attributes
// belong to the components: an id in the copy could collide with #copy-status
// or an install command id that scripts and checks rely on.
const allowedMarkup = { code: {}, em: {}, br: {}, span: { className: ['nowrap'] } };

/** @returns {string[]} why this *Html value is not acceptable copy markup */
function markupErrors(html) {
  const tree = parse(html);
  const errors = [];
  // Named references, so the canonical form of a literal & is &amp;.
  const canonical = toHtml(tree, { characterReferences: { useNamedReferences: true } });
  if (canonical !== html) errors.push(`does not round-trip: ${JSON.stringify(canonical)}`);
  for (const el of elements(tree)) {
    const allowed = allowedMarkup[el.tagName];
    if (!allowed) errors.push(`<${el.tagName}> is not allowed`);
    else if (JSON.stringify(el.properties) !== JSON.stringify(allowed)) errors.push(`<${el.tagName}> has attributes ${JSON.stringify(el.properties)}`);
  }
  return errors;
}

/** The nested element structure with only <code> text kept: prose may differ by locale, markup and code may not. */
function markupShape(html) {
  const shape = (node) => node.type !== 'element' ? null : {
    tag: node.tagName,
    properties: node.properties,
    children: node.tagName === 'code' ? [textOf(node)] : node.children.map(shape).filter(Boolean),
  };
  return parse(html).children.map(shape).filter(Boolean);
}

for (const locale of ['en', 'ko', 'zh-cn', 'ja']) {
  test(`${locale} landing copy matches the schema`, () => {
    const result = landingSchema.safeParse(copy[locale]);
    assert.ok(result.success, result.error?.message);
  });
}

test('landing copy schema rejects an unknown key and a missing card', () => {
  assert.equal(landingSchema.safeParse({ ...copy.en, extra: 'x' }).success, false);
  const short = structuredClone(copy.ko);
  delete short.features.cards.privacy;
  assert.equal(landingSchema.safeParse(short).success, false);
});

test('*Html landing copy round-trips and uses only code, em, br and span.nowrap', () => {
  for (const locale of ['en', 'ko', 'zh-cn', 'ja']) {
    for (const [at, value] of htmlLeaves(locale)) assert.deepEqual(markupErrors(value), [], `${locale} ${at}`);
  }
});

test('translated *Html fields carry the English markup and code', () => {
  // Every file passes the same strict schema above, so they have the same keys.
  const fields = htmlLeaves('en');
  assert.ok(fields.length > 0);
  for (const locale of ['ko', 'zh-cn', 'ja']) {
    const translated = new Map(htmlLeaves(locale));
    for (const [at, en] of fields) assert.deepEqual(markupShape(translated.get(at)), markupShape(en), `${locale} ${at}`);
  }
});

test('plain landing copy fields hold no markup', () => {
  for (const locale of ['en', 'ko', 'zh-cn', 'ja']) {
    for (const [at, value] of leaves(copy[locale])) {
      if (!/Html$/.test(at)) assert.doesNotMatch(String(value), /<[a-z/]/i, `${locale} ${at} is escaped text; move markup to an *Html field`);
    }
  }
});

test('*Html checks reject markup that would escape or differ from what is checked', () => {
  for (const html of [
    'Part one</li>Part two',
    '<CODE>mm add</CODE>',
    '<span class="nowrap" id="copy-status">x</span>',
    '<a href="/x/">x</a>',
    '<code data-copy="install-cmd">x</code>',
    '<span class="nowrap other">x</span>',
    '<code>unclosed',
  ]) assert.notDeepEqual(markupErrors(html), [], html);
  assert.deepEqual(markupErrors('<em>a</em><br><code>b</code> &amp; c → d'), []);
  assert.notDeepEqual(markupErrors('a & b'), []);
  assert.notDeepEqual(markupShape('<code>mem_status</code>'), markupShape('<code>mem_stats</code>'));
  assert.notDeepEqual(markupShape('Run <code>a</code>'), markupShape('Run <em>a</em>'));
  assert.notDeepEqual(markupShape('<em><span class="nowrap">A</span></em>'), markupShape('<em></em><span class="nowrap">B</span>'));
  assert.deepEqual(markupShape('Run <code>a</code> now'), markupShape('<code>a</code>를 실행합니다'));
});
