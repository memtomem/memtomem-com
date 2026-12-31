// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLlmsTxt from 'starlight-llms-txt';
import starlightSidebarTopics from 'starlight-sidebar-topics';
import { navLabel, topics, topicSlugs } from './src/data/site-nav.mjs';

// llms.txt links each English page's Markdown (src/pages/[...slug].md.ts), so a tool can fetch one page.
const markdownPages = topicSlugs()
	.map(({ slug, group }) => `- [${group} · ${navLabel(slug, 'en')}](https://memtomem.com/${slug}.md)`)
	.join('\n');

// https://astro.build/config
export default defineConfig({
	site: 'https://memtomem.com',
	// Astro 7's default ('jsx') drops the line-break whitespace between inline elements in .astro files.
	compressHTML: true,
	integrations: [
		starlight({
			title: 'memtomem',
			logo: {
				light: './src/assets/logo-light.svg',
				dark: './src/assets/logo-dark.svg',
				replacesTitle: true,
			},
			description: 'MCP-native memory infrastructure for AI agents — STM + LTM separated architecture',
			defaultLocale: 'root',
			locales: {
				root: { label: 'English', lang: 'en' },
				ko: { label: '한국어', lang: 'ko' },
				'zh-cn': { label: '简体中文', lang: 'zh-CN' },
				ja: { label: '日本語', lang: 'ja' },
			},
			// Shows each page's last change from its Git history (CI checks out the full history for it).
			lastUpdated: true,
			editLink: { baseUrl: 'https://github.com/memtomem/memtomem-com/edit/main/' },
			// src/pages/404.astro replaces it with one page that answers in the visitor's locale.
			disable404Route: true,
			// Per-page head entries: link-preview card, fonts, structured data (the head below is shared).
			routeMiddleware: './src/routeData.ts',
			head: [
				{
					tag: 'script',
					// Dark by default on a first visit only. Starlight stores "auto" as '', so test
					// for a missing key (null), not a falsy one, or "auto" is lost on every load.
					content: `;(function(){if(localStorage.getItem('starlight-theme')===null){localStorage.setItem('starlight-theme','dark');document.documentElement.setAttribute('data-theme','dark')}})()`,
				},
				{
					tag: 'link',
					attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
				},
				{
					tag: 'meta',
					attrs: { name: 'theme-color', content: '#534AB7' },
				},
				{
					tag: 'meta',
					attrs: { property: 'og:type', content: 'website' },
				},
				{
					tag: 'meta',
					attrs: { property: 'og:site_name', content: 'memtomem' },
				},
				{
					tag: 'meta',
					attrs: { property: 'og:image', content: 'https://memtomem.com/og-image.png' },
				},
				{
					tag: 'meta',
					attrs: { property: 'og:image:width', content: '1200' },
				},
				{
					tag: 'meta',
					attrs: { property: 'og:image:height', content: '630' },
				},
				{
					tag: 'meta',
					attrs: { name: 'twitter:card', content: 'summary_large_image' },
				},
				{
					tag: 'meta',
					attrs: { name: 'twitter:image', content: 'https://memtomem.com/og-image.png' },
				},
			],
			social: [
				// One link to the organization; the footer and product pages link each repository.
				{ icon: 'github', label: 'GitHub', href: 'https://github.com/memtomem' },
			],
			// The sidebar is defined per product tab in src/data/site-nav.mjs.
			components: {
				SiteTitle: './src/components/starlight/SiteTitle.astro',
				Sidebar: './src/components/starlight/Sidebar.astro',
				PageTitle: './src/components/starlight/PageTitle.astro',
				Hero: './src/components/starlight/Hero.astro',
				Footer: './src/components/starlight/Footer.astro',
			},
			plugins: [
				// The landing pages render in the Starlight frame without a topic.
				starlightSidebarTopics(topics, { exclude: ['', '/ko', '/zh-cn', '/ja'].flatMap((base) => [base || '/', `${base}/s1ops`, `${base}/ltm`, `${base}/stm`]) }),
				starlightLlmsTxt({
					projectName: 'memtomem',
					description: 'MCP-native long and short-term memory infrastructure for AI agents. LTM (memtomem) provides persistent storage and hybrid search; STM (memtomem-stm) adds proxy-time compression and proactive memory surfacing.',
					details: `Each page is also available as Markdown at its own address:\n\n${markdownPages}`,
				}),
			],
			customCss: ['./src/styles/tokens.css', './src/styles/custom.css', './src/styles/chrome.css'],
		}),
	],
});
