import docsContract from '../data/docs-contract.json';
import type { LandingCopy } from './landing-schema';
import { route, type Locale } from './landing';

type HeadEntry = { tag: 'title' | 'meta' | 'link' | 'script'; attrs?: Record<string, string>; content?: string };

const ogLocale: Record<Locale, string> = { en: 'en_US', ko: 'ko_KR' };

/**
 * Opens the Korean landing for a first visit to / from a browser whose first
 * language is Korean. Runs before paint, landing pages only (crawlers and the
 * English canonical are unaffected). A choice made on the site sticks: arriving
 * at either landing from another page of the site (the language picker, the
 * logo) records that locale, and a recorded locale wins over the browser's.
 */
function localeRedirect(locale: Locale): string {
	const here = JSON.stringify(locale);
	const ko = JSON.stringify(route('ko', '/'));
	return `;(function(){try{var k='mm-locale',r=document.referrer,s=r&&new URL(r).origin===location.origin;if(s){localStorage.setItem(k,${here});return}if(${here}!=='en')return;var v=localStorage.getItem(k);if(v===null){var l=(navigator.languages&&navigator.languages[0])||navigator.language||'';v=/^ko\\b/i.test(l)?'ko':null}if(v==='ko'){localStorage.setItem(k,'ko');location.replace(${ko}+location.search+location.hash)}}catch(e){}})()`;
}

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Head entries the landing adds to Starlight's. Starlight already writes the
 * description, canonical, hreflang (en, ko, x-default), sitemap, og:title/url/
 * description/site_name and twitter:card, and src/routeData.ts swaps in the
 * Korean card image. Starlight merges same-key tags, so the title here replaces
 * its "title | memtomem" form; alternate links are not merged and so are left out.
 */
export function landingHead(locale: Locale, copy: LandingCopy): HeadEntry[] {
	const other: Locale = locale === 'en' ? 'ko' : 'en';
	const url = `https://memtomem.com${route(locale, '/')}`;
	const jsonLd = {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'memtomem',
				description: copy.head.structuredDescription,
				url,
				inLanguage: locale,
				softwareVersion: docsContract.core.version,
				applicationCategory: 'DeveloperApplication',
				operatingSystem: 'Cross-platform',
				license: 'https://opensource.org/licenses/Apache-2.0',
				sameAs: ['https://github.com/memtomem/memtomem'],
				offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
				author: { '@type': 'Organization', name: 'DAPADA Inc.' },
			},
			{ '@type': 'WebSite', name: 'memtomem', url: 'https://memtomem.com/', inLanguage: locale },
		],
	};
	return [
		// Starlight writes the title element's content as HTML; the copy is plain text.
		{ tag: 'title', content: escapeHtml(copy.head.title) },
		{ tag: 'meta', attrs: { name: 'theme-color', content: '#534AB7' } },
		{ tag: 'meta', attrs: { property: 'og:locale', content: ogLocale[locale] } },
		{ tag: 'meta', attrs: { property: 'og:locale:alternate', content: ogLocale[other] } },
		{ tag: 'meta', attrs: { name: 'twitter:title', content: copy.head.title } },
		{ tag: 'meta', attrs: { name: 'twitter:description', content: copy.head.description } },
		{ tag: 'script', content: localeRedirect(locale) },
		{ tag: 'script', attrs: { type: 'application/ld+json' }, content: JSON.stringify(jsonLd).replace(/</g, '\\u003c') },
	];
}
