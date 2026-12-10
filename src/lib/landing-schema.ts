import { z } from 'astro/zod';

// Landing copy for one locale. Only copy lives here: hrefs, ids, commands, tag
// classes, product names and display order stay in the components, so the locales
// cannot drift apart on them. Cards and links are keyed by a stable id rather than
// listed, so reordering one locale's copy cannot attach it to another link.
// Fields ending in `Html` may hold inline markup (scripts/landing-copy.test.mjs
// limits which) and are rendered with set:html; every other field is escaped text.
const text = z.string().min(1);
const card = z.strictObject({ title: text, bodyHtml: text });
const step = z.strictObject({ when: text, bodyHtml: text });

export const landingSchema = z.strictObject({
	head: z.strictObject({ title: text, description: text, structuredDescription: text }),
	nav: z.strictObject({ architecture: text, getStarted: text }),
	hero: z.strictObject({ badge: text, titleHtml: text, sub: text }),
	loop: z.strictObject({ save: step, resume: step, update: step }),
	install: z.strictObject({
		tablistLabel: text,
		copy: z.strictObject({ label: text, done: text, fail: text }),
		cliLead: text,
		quickStartLink: text,
		codexLead: text,
		prerequisiteLink: text,
		pluginNoteHtml: text,
	}),
	features: z.strictObject({
		lead: text,
		text,
		cards: z.strictObject({
			hybridSearch: card,
			projectWorkflows: card,
			contextGateway: card,
			surfacing: card,
			compression: card,
			privacy: card,
		}),
	}),
	architecture: z.strictObject({
		lead: text,
		text,
		ltmOverview: text,
		stmOverview: text,
		clientsLabel: text,
		otherClients: text,
		stmRole: text,
		surfacing: text,
		ltmRole: text,
		ltmTools: text,
		upstream: text,
		caption: text,
	}),
	nextSteps: z.strictObject({
		lead: text,
		text,
		cards: z.strictObject({
			quickstart: card.extend({ tag: text }),
			connectClient: card.extend({ tag: text }),
			vibeCoding: card.extend({ tag: text }),
			langgraph: card.extend({ tag: text }),
		}),
	}),
	footer: z.strictObject({
		tagline: text,
		start: z.strictObject({
			heading: text,
			links: z.strictObject({ quickstart: text, connectClient: text, installation: text, choosePath: text }),
		}),
		guides: z.strictObject({
			heading: text,
			links: z.strictObject({ memoryPersistence: text, indexAndImport: text, firstProxy: text, troubleshooting: text }),
		}),
		project: text,
	}),
});

export type LandingCopy = z.infer<typeof landingSchema>;
