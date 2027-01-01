import { defineCollection, reference } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

const OFFICIAL = ['ytimg.com', 'hololivepro.com', 'hololive.tv', 'cover-corp.com', 'hololive-official-cardgame.com'];
// These hosts also serve other sites, so only one folder of each is allowed.
const SHARED = [['images.microcms-assets.io', '/assets/6368857617454c2591b02acff18e76bb/']] as const;
const officialImage = z.url().refine((u) => {
  const { protocol, hostname, pathname } = new URL(u);
  return (
    protocol === 'https:' &&
    (OFFICIAL.some((d) => hostname === d || hostname.endsWith(`.${d}`)) ||
      SHARED.some(([host, folder]) => hostname === host && pathname.startsWith(folder)))
  );
}, 'image must be served by an official domain');

const date = z.string().regex(/^\d{4}(-\d{2}(-\d{2})?)?$/);
const youtube = z.string().regex(/^[\w-]{11}$/);

const color = z.string().regex(/^#[0-9a-f]{6}$/i);

const branches = defineCollection({
  loader: file('src/data/branches.yaml'),
  schema: z.object({
    name: z.string(),
    color,
    colorDark: color.optional(),
    start: date,
    end: date.optional(),
    mergesInto: reference('branches').optional(),
  }),
});

const talents = defineCollection({
  loader: file('src/data/talents.yaml'),
  schema: z.object({
    name: z.string(),
    branch: reference('branches'),
    url: z.url().optional(),
    image: officialImage.optional(),
    icon: officialImage.optional(),
  }),
});

// In percent of the artwork's width.
const faces = defineCollection({
  loader: file('src/data/faces.yaml'),
  schema: z
    .object({ x: z.number(), eyes: z.number(), chin: z.number() })
    .refine(({ eyes, chin }) => chin > eyes, 'chin must be below the eyes'),
});

const moment = z.object({
  date,
  title: z.string().max(80),
  talents: z.array(reference('talents')).default([]),
  youtube: youtube.optional(),
  youtubeExternal: youtube.optional(),
});

const event = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  date,
  title: z.string().max(80),
  summary: z.string().max(280),
  type: z.enum(['debut', 'departure', 'live', 'milestone', 'media', 'company']),
  branch: reference('branches'),
  talents: z.array(reference('talents')).default([]),
  moments: z.array(moment).default([]),
  highlight: z.boolean().default(false),
  sensitive: z.boolean().default(false),
  wholeCast: z.boolean().default(false),
  youtube: youtube.optional(),
  image: officialImage.optional(),
  sources: z.array(z.url()).min(1),
});

const years = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/events' }),
  schema: z.object({ year: z.number().int(), events: z.array(event) }),
});

const translations = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/i18n/events' }),
  schema: z.record(
    z.string(),
    z.object({
      title: z.string().optional(),
      summary: z.string().optional(),
      moments: z.array(z.string()).optional(),
    }),
  ),
});

const names = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/i18n/names' }),
  schema: z.record(z.string(), z.string()),
});

export const collections = { branches, talents, faces, years, translations, names };
