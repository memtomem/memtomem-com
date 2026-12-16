// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLlmsTxt from 'starlight-llms-txt';
import starlightSidebarTopics from 'starlight-sidebar-topics';
import { topics } from './src/data/site-nav.mjs';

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
			// Swaps the link-preview card on translated pages (the head below is shared).
			routeMiddleware: './src/routeData.ts',
			head: [
				{
					tag: 'script',
					// Dark by default on a first visit only. Starlight stores "auto" as '', so test
					// for a missing key (null), not a falsy one, or "auto" is lost on every load.
					content: `;(function(){if(localStorage.getItem('starlight-theme')===null){localStorage.setItem('starlight-theme','dark');document.documentElement.setAttribute('data-theme','dark')}})()`,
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
				{ icon: 'github', label: 'memtomem (LTM)', href: 'https://github.com/memtomem/memtomem' },
				{ icon: 'github', label: 'memtomem-stm', href: 'https://github.com/memtomem/memtomem-stm' },
			],
			// The sidebar is defined per product tab in src/data/site-nav.mjs.
			components: {
				SiteTitle: './src/components/starlight/SiteTitle.astro',
				Sidebar: './src/components/starlight/Sidebar.astro',
				Hero: './src/components/starlight/Hero.astro',
				Footer: './src/components/starlight/Footer.astro',
			},
			plugins: [
				// The landing pages render in the Starlight frame without a topic.
				starlightSidebarTopics(topics, { exclude: ['', '/ko', '/zh-cn', '/ja'].flatMap((base) => [base || '/', `${base}/s1ops`, `${base}/ltm`, `${base}/stm`]) }),
				starlightLlmsTxt({
					projectName: 'memtomem',
					description: 'MCP-native long and short-term memory infrastructure for AI agents. LTM (memtomem) provides persistent storage and hybrid search; STM (memtomem-stm) adds proxy-time compression and proactive memory surfacing.',
				}),
			],
			customCss: ['./src/styles/tokens.css', './src/styles/custom.css', './src/styles/chrome.css'],
		}),
	],
});
