import { getEntry } from 'astro:content';
import type { LandingCopy } from './landing-schema';

export type Locale = 'en' | 'ko';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Site path for a route in a locale: route('ko', '/guides/quickstart/') → '/ko/guides/quickstart/'. */
export function route(locale: Locale, path: string): string {
	return `${base}${locale === 'en' ? '' : '/ko'}${path}`;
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
	for (const locale of ['en', 'ko'] as const) {
		for (const slug of ['/', '/ltm/', '/stm/', '/s1ops/'] as const) {
			if (path === route(locale, slug)) return { locale, slug };
		}
	}
	return undefined;
}

export function landingLocale(pathname: string): Locale | undefined {
	return landingPage(pathname)?.locale;
}
