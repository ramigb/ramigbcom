import { getCollection } from 'astro:content'

export const fmtDate = (d: Date) =>
  d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export const categories = {
  'applied-ai': 'Applied AI',
  engineering: 'Engineering',
  leadership: 'Leadership',
  product: 'Product',
} as const

export const getPosts = async () =>
  (await getCollection('posts', (p) => import.meta.env.DEV || !p.data.draft)).sort(
    (a, b) => +b.data.published - +a.data.published,
  )
