import docsContract from '../data/docs-contract.json';
import sdkVersions from '../data/sdk-versions.json';
import { topics, topicSlugs } from '../data/site-nav.mjs';
import type { LandingCopy } from './landing-schema';
import { localeIds, locales, route, type Locale } from './landing';

type HeadEntry = { tag: 'title' | 'meta' | 'link' | 'script'; attrs?: Record<string, string>; content?: string };

export const ogLocale: Record<Locale, string> = { en: 'en_US', ko: 'ko_KR', 'zh-cn': 'zh_CN', ja: 'ja_JP' };

/**
 * Opens the Korean, Simplified Chinese or Japanese landing for a first visit to / from a
 * browser whose first language is that one (Traditional Chinese stays on English). Runs before paint, landing pages only (crawlers and the
 * English canonical are unaffected). A choice made on the site sticks: arriving
 * at any landing from another page of the site (the language picker, the
 * logo) records that locale, and a recorded locale wins over the browser's.
 */
function localeRedirect(locale: Locale): string {
	const here = JSON.stringify(locale);
	const targets = JSON.stringify({ ko: route('ko', '/'), 'zh-cn': route('zh-cn', '/'), ja: route('ja', '/') });
	return `;(function(){try{var k='mm-locale',r=document.referrer,s=r&&new URL(r).origin===location.origin;if(s){localStorage.setItem(k,${here});return}if(${here}!=='en')return;var v=localStorage.getItem(k);if(v===null){var l=(navigator.languages&&navigator.languages[0])||navigator.language||'';v=/^ko\\b/i.test(l)?'ko':/^zh(?!-(hant|tw|hk|mo)\\b)\\b/i.test(l)?'zh-cn':/^ja\\b/i.test(l)?'ja':null}var t=${targets};if(v&&Object.hasOwn(t,v)){localStorage.setItem(k,v);location.replace(t[v]+location.search+location.hash)}}catch(e){}})()`;
}

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Head entries the landing adds to Starlight's. Starlight already writes the
 * description, canonical, hreflang (en, ko, zh-CN, ja, x-default), sitemap, og:title/url/
 * description/site_name and twitter:card, and src/routeData.ts swaps in the
 * locale's card image. Starlight merges same-key tags, so the title here replaces
 * its "title | memtomem" form; alternate links are not merged and so are left out.
 */
export function landingHead(locale: Locale, copy: LandingCopy): HeadEntry[] {
	const url = `https://memtomem.com${route(locale, '/')}`;
	const jsonLd = {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'memtomem',
				description: copy.head.structuredDescription,
				url,
				inLanguage: locales[locale].lang,
				softwareVersion: docsContract.core.version,
				applicationCategory: 'DeveloperApplication',
				operatingSystem: 'Cross-platform',
				license: 'https://opensource.org/licenses/Apache-2.0',
				sameAs: ['https://github.com/memtomem/memtomem'],
				offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
				author: { '@type': 'Organization', name: 'DAPADA Inc.' },
			},
			{ '@type': 'WebSite', name: 'memtomem', url: 'https://memtomem.com/', inLanguage: locales[locale].lang },
		],
	};
	return [
		// Starlight writes the title element's content as HTML; the copy is plain text.
		{ tag: 'title', content: escapeHtml(copy.head.title) },
		{ tag: 'meta', attrs: { property: 'og:locale', content: ogLocale[locale] } },
		...localeIds.filter((id) => id !== locale).map((id): HeadEntry => ({ tag: 'meta', attrs: { property: 'og:locale:alternate', content: ogLocale[id] } })),
		{ tag: 'meta', attrs: { name: 'twitter:title', content: copy.head.title } },
		{ tag: 'meta', attrs: { name: 'twitter:description', content: copy.head.description } },
		{ tag: 'script', content: localeRedirect(locale) },
		{ tag: 'script', attrs: { type: 'application/ld+json' }, content: JSON.stringify(jsonLd).replace(/</g, '\\u003c') },
	];
}

interface PageMeta { url: string; title: string; description: string; lang: string }

const publisher = { '@type': 'Organization', name: 'DAPADA Inc.', url: 'https://memtomem.com/' };
const serialize = (graph: object[]) => JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');

const products = {
	'/ltm/': { name: 'memtomem', version: docsContract.core.version, repo: 'https://github.com/memtomem/memtomem' },
	'/stm/': { name: 'memtomem-stm', version: docsContract.stm.version, repo: 'https://github.com/memtomem/memtomem-stm' },
	'/s1ops/': { name: 's1ops', version: sdkVersions.s1ops, repo: 'https://github.com/memtomem/s1ops' },
} as const;

/** Structured data for a product page: the package it presents, at its documented version. */
export function productJsonLd(slug: keyof typeof products, page: PageMeta): string {
	const { name, version, repo } = products[slug];
	return serialize([{
		'@type': 'SoftwareApplication',
		name,
		description: page.description,
		url: page.url,
		inLanguage: page.lang,
		softwareVersion: version,
		applicationCategory: 'DeveloperApplication',
		operatingSystem: 'Cross-platform',
		license: 'https://opensource.org/licenses/Apache-2.0',
		sameAs: [repo],
		offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
		author: publisher,
	}]);
}

/** Structured data for a document: the article and its place under the product tab. */
export function docJsonLd(locale: Locale, page: PageMeta & { modified?: Date }): string {
	const slug = page.url.replace(`https://memtomem.com${route(locale, '/')}`, '').replace(/\/$/, '');
	const topic = topics.find(({ id }) => id === topicSlugs().find((entry) => entry.slug === slug)?.topic);
	const trail = [
		{ name: 'memtomem', item: `https://memtomem.com${route(locale, '/')}` },
		...(topic && topic.link !== `/${slug}/` ? [{ name: topic.label[locales[locale].lang as keyof typeof topic.label], item: `https://memtomem.com${route(locale, topic.link)}` }] : []),
		{ name: page.title, item: page.url },
	];
	return serialize([
		{
			'@type': 'TechArticle',
			headline: page.title,
			description: page.description,
			url: page.url,
			inLanguage: page.lang,
			...(page.modified && { dateModified: page.modified.toISOString() }),
			author: publisher,
			publisher,
			isPartOf: { '@type': 'WebSite', name: 'memtomem', url: 'https://memtomem.com/' },
		},
		{ '@type': 'BreadcrumbList', itemListElement: trail.map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, ...crumb })) },
	]);
}
