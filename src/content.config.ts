import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';
import { landingSchema } from './lib/landing-schema';

export const collections = {
	docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
	landing: defineCollection({
		loader: glob({ pattern: '*.json', base: './src/content/landing' }),
		schema: landingSchema,
	}),
};
