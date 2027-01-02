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
	hero: z.strictObject({
		badge: text,
		titleHtml: text,
		sub: text,
		cta: z.strictObject({ quickStart: text, github: text }),
	}),
	loop: z.strictObject({ save: step, resume: step, harvest: step }),
	install: z.strictObject({
		tablistLabel: text,
		copy: z.strictObject({ label: text, done: text, fail: text }),
		cliLead: text,
		cliNoteHtml: text,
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
	stmTrial: z.strictObject({
		lead: text,
		text,
		requires: text,
		note: text,
		guideLink: text,
		// {percent} is filled in from the contract's sample output.
		compare: z.strictObject({ label: text, direct: text, stm: text, fewer: text }),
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
		// Link labels come from the sidebar labels in src/data/site-nav.mjs.
		start: z.strictObject({ heading: text }),
		guides: z.strictObject({ heading: text }),
		project: text,
	}),
});

export type LandingCopy = z.infer<typeof landingSchema>;
