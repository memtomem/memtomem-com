import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import koreanFont from 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css?url';
import latinFont from 'pretendard/dist/web/variable/woff2-dynamic-subset/PretendardVariable.subset.91.woff2?url';
import { docMarkdownPath, landingPage, locales, type Locale } from './lib/landing';
import { docJsonLd, ogLocale, productJsonLd } from './lib/seo';

const cards: Record<string, string> = {
	ko: 'https://memtomem.com/og-image-ko.png',
	'zh-cn': 'https://memtomem.com/og-image-zh-cn.png',
	ja: 'https://memtomem.com/og-image-ja.png',
};

// Head entries that depend on the page: Starlight's config-wide head is the same everywhere.
export const onRequest = defineRouteMiddleware((context) => {
	const route = context.locals.starlightRoute;
	const locale = (route.locale ?? 'en') as Locale;
	const { head, entry } = route;
	const landing = landingPage(context.url.pathname);
	const notFound = /^\/404(\.html|\/)?$/.test(context.url.pathname);

	// Every locale sets its Latin text in this file; preloading it avoids a late font swap.
	head.push({ tag: 'link', attrs: { rel: 'preload', href: latinFont, as: 'font', type: 'font/woff2', crossorigin: 'anonymous' } });
	// The full Korean subset list is 55 KB of @font-face rules, so only Korean pages load it.
	// It arrives without blocking the first paint: Hangul shows in the system face until then.
	if (locale === 'ko') head.push({ tag: 'link', attrs: { rel: 'stylesheet', href: koreanFont, media: 'print', onload: "this.media='all'" } });

	if (notFound) {
		// The page answers for any missing URL, so it has no address or translations of its own.
		route.head = head.filter(({ tag, attrs }) => !(tag === 'link' && (attrs?.rel === 'canonical' || attrs?.rel === 'alternate')) && attrs?.property !== 'og:url');
		route.head.push({ tag: 'meta', attrs: { name: 'robots', content: 'noindex' } });
		return;
	}

	for (const item of head) {
		const key = item.attrs?.property ?? item.attrs?.name;
		if ((key === 'og:image' || key === 'twitter:image') && cards[locale]) item.attrs = { ...item.attrs, content: cards[locale] };
		// Open Graph wants language_TERRITORY; Starlight writes the bare language tag.
		if (key === 'og:locale') item.attrs = { ...item.attrs, content: ogLocale[locale] };
		if (key === 'og:type' && !landing) item.attrs = { ...item.attrs, content: 'article' };
	}

	const page = { url: `https://memtomem.com${context.url.pathname}`, title: entry.data.title, description: entry.data.description ?? '', lang: locales[locale].lang };
	if (landing) {
		// The home page adds its own structured data (landingHead in src/lib/seo.ts).
		if (landing.slug !== '/') head.push({ tag: 'script', attrs: { type: 'application/ld+json' }, content: productJsonLd(landing.slug, page) });
		return;
	}
	const markdown = docMarkdownPath(entry.id);
	head.push(
		{ tag: 'link', attrs: { rel: 'alternate', type: 'text/markdown', href: markdown } },
		{ tag: 'script', attrs: { type: 'application/ld+json' }, content: docJsonLd(locale, { ...page, modified: route.lastUpdated }) },
	);
});
