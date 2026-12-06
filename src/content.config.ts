import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

// content/posts/<slug>/index.md -> /blog/<slug>/. A cover image sits next to it (`cover: ./cover.jpg`); it is the picture shown when the post is shared.
const posts = defineCollection({
  loader: glob({
    base: './content/posts',
    pattern: '*/index.md',
    generateId: ({ entry }) => entry.replace(/\/index\.md$/, ''),
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string().min(1),
      summary: z.string().min(1).max(220),
      published: z.coerce.date(),
      category: z.enum(['applied-ai', 'engineering', 'leadership', 'product']),
      cover: image().optional(),
      coverAlt: z.string().optional(), // describes the cover for screen readers
      draft: z.boolean().default(false), // drafts show in `npm run dev` only
    }),
})

// content/lab/*.md: one creation per file; the body is the text shown when it opens.
const lab = defineCollection({
  loader: glob({ base: './content/lab', pattern: '*.md' }),
  schema: z.object({
    order: z.number().int(),
    name: z.string().min(1),
    line: z.string().min(1),
    embed: z.string().url().optional(), // a page shown in a frame under the text
  }),
})

// content/changelog/*.md: the body is the one-line entry. The newest one is also the "Now playing" line.
const changelog = defineCollection({
  loader: glob({ base: './content/changelog', pattern: '*.md' }),
  schema: z.object({ date: z.coerce.date() }),
})

export const collections = { posts, lab, changelog }
