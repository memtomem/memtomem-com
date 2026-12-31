import { getEntry } from 'astro:content';
import type { LandingCopy } from './landing-schema';

export type Locale = 'en' | 'ko' | 'zh-cn' | 'ja';

/** Every locale, in language-picker order, with its name in its own language and its BCP 47 tag. */
export const locales: Record<Locale, { name: string; lang: string }> = {
	en: { name: 'English', lang: 'en' },
	ko: { name: '한국어', lang: 'ko' },
	'zh-cn': { name: '简体中文', lang: 'zh-CN' },
	ja: { name: '日本語', lang: 'ja' },
};
export const localeIds = Object.keys(locales) as Locale[];

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Site path for a route in a locale: route('ko', '/guides/quickstart/') → '/ko/guides/quickstart/'. */
export function route(locale: Locale, path: string): string {
	return `${base}${locale === 'en' ? '' : `/${locale}`}${path}`;
}

/** A route that is already locale-specific (e.g. from the docs contract), with the base prefixed. */
export function sitePath(path: string): string {
	return `${base}${path}`;
}

export async function landingCopy(locale: Locale): Promise<LandingCopy> {
	const entry = await getEntry('landing', locale);
	if (!entry) throw new Error(`src/content/landing/${locale}.json is missing`);
	return entry.data;
}

/** Exact matches keep nested documentation on its own sidebar. */
export function landingPage(pathname: string) {
	const path = pathname.endsWith('/') ? pathname : `${pathname}/`;
	for (const locale of localeIds) {
		for (const slug of ['/', '/ltm/', '/stm/', '/s1ops/'] as const) {
			if (path === route(locale, slug)) return { locale, slug };
		}
	}
	return undefined;
}

export function landingLocale(pathname: string): Locale | undefined {
	return landingPage(pathname)?.locale;
}

/** The Markdown copy of a document (src/pages/[...slug].md.ts), by collection id: 'ko/guides/quickstart' → '/ko/guides/quickstart.md'. */
export function docMarkdownPath(id: string): string {
	return `${base}/${id}.md`;
}
