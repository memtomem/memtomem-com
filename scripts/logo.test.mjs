import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fromXml } from 'xast-util-from-xml';

// The header logo is loaded through <img>, so the SVG must stand alone: a browser shows a broken
// image for any XML error (an XML comment containing "--" once did), and <text> falls back to
// whatever font the OS has. This guards those two regressions; whether the outlines draw the
// right wordmark is checked by looking at the rendered header.
const logos = ['src/assets/logo-light.svg', 'src/assets/logo-dark.svg'];

const elements = (node) => node.type === 'element' || node.type === 'root'
	? [...(node.type === 'element' ? [node] : []), ...node.children.flatMap(elements)]
	: [];

for (const file of logos) {
	test(`${file} parses as XML and has no <text>`, async () => {
		const svg = await readFile(path.join(process.cwd(), file), 'utf8');
		let tree;
		assert.doesNotThrow(() => { tree = fromXml(svg); }, `${file} is not well-formed XML`);
		const [root, ...rest] = tree.children.filter((node) => node.type === 'element');
		assert.equal(rest.length, 0);
		assert.equal(root.name, 'svg');
		assert.equal(root.attributes.xmlns, 'http://www.w3.org/2000/svg');
		// Starlight sizes the <img> from the viewBox; another one shifts the header.
		assert.equal(root.attributes.viewBox, '0 0 160 28');
		assert.deepEqual(elements(root).filter((node) => ['text', 'tspan'].includes(node.name)), [],
			'outline the wordmark instead of using <text>');
	});
}
