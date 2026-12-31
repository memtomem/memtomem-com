// The Markdown copy of every document, next to its page: /guides/quickstart.md.
// The page's "Copy as Markdown" button, its <link rel="alternate"> and llms.txt point here.
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import { docMarkdown } from '../lib/doc-markdown';

export const getStaticPaths: GetStaticPaths = async () =>
	(await getCollection('docs')).map((entry) => ({ params: { slug: entry.id }, props: { entry } }));

export const GET: APIRoute<{ entry: CollectionEntry<'docs'> }> = ({ props }) =>
	new Response(docMarkdown(props.entry), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
