import type { CollectionEntry } from 'astro:content';

const site = 'https://memtomem.com';

/** Applies `change` outside fenced code blocks, so samples stay exactly as written. */
function outsideCode(text: string, change: (part: string) => string): string {
	return text.split(/(^[ \t]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?^[ \t]*\2[ \t]*$)/m)
		// The split keeps the fence capture; drop it (every third item after the block).
		.filter((_, index) => index % 3 !== 2)
		.map((part, index) => index % 2 ? part : change(part))
		.join('');
}

/**
 * A document as plain Markdown for the copy button and for tools that read one page: its
 * title and address first, site-only markup (anchors, imports, tab components, diagrams)
 * removed or reduced to text, and links made absolute.
 */
export function docMarkdown(entry: CollectionEntry<'docs'>): string {
	const { title, description } = entry.data;
	const body = outsideCode(entry.body ?? '', (part) => part
		.replace(/^import\s.+$\n?/gm, '')
		.replace(/<a id="[^"]*"><\/a>/g, '')
		.replace(/<svg[\s\S]*?<\/svg>\n?/g, '')
		.replace(/<\/?figure[^>]*>\n?/g, '')
		.replace(/<figcaption>([\s\S]*?)<\/figcaption>/g, '$1')
		.replace(/^[ \t]*<\/?Tabs[^>]*>[ \t]*\n?/gm, '')
		.replace(/^[ \t]*<TabItem label="([^"]*)"[^>]*>[ \t]*$/gm, '**$1**\n')
		.replace(/^[ \t]*<\/TabItem>[ \t]*\n?/gm, '')
		.replace(/\]\(\//g, `](${site}/`)
		.replace(/\n{3,}/g, '\n\n'));
	return `# ${title}\n\n${description ? `> ${description}\n\n` : ''}Source: ${site}/${entry.id}/\n\n${body.trim()}\n`;
}
