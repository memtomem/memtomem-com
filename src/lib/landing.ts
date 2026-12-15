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

/** Match the product landing with and without the trailing slash. */
export function isS1ops(pathname: string): boolean {
	const path = pathname.endsWith('/') ? pathname : `${pathname}/`;
	return path === route('en', '/s1ops/') || path === route('ko', '/s1ops/');
}

/** The landing page's locale if `pathname` is a landing page, else undefined. */
export function landingLocale(pathname: string): Locale | undefined {
	const path = pathname.endsWith('/') ? pathname : `${pathname}/`;
	const slug = isS1ops(path) ? '/s1ops/' : '/';
	return (['en', 'ko'] as const).find((locale) => route(locale, slug) === path);
}
