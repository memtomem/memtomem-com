import { defineRouteMiddleware } from '@astrojs/starlight/route-data';

const cards: Record<string, string> = {
	ko: 'https://memtomem.com/og-image-ko.png',
	'zh-cn': 'https://memtomem.com/og-image-zh-cn.png',
	ja: 'https://memtomem.com/og-image-ja.png',
};

// Docs pages share the config-wide head; translated pages show their own link-preview card.
export const onRequest = defineRouteMiddleware((context) => {
	const route = context.locals.starlightRoute;
	const card = cards[route.locale ?? ''];
	if (!card) return;
	for (const entry of route.head) {
		const key = entry.attrs?.property ?? entry.attrs?.name;
		if (key === 'og:image' || key === 'twitter:image') {
			entry.attrs = { ...entry.attrs, content: card };
		}
	}
});
