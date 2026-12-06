// RSS feed: /blog/rss.xml (same address as the previous site). Handwritten; the format is small.
import type { APIContext } from 'astro'
import { getPosts } from '../../site'

const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`)

export async function GET({ site }: APIContext) {
  const abs = (path: string) => new URL(path, site).href
  const posts = await getPosts()
  const items = posts.map(
    (p) => `<item>
  <title>${esc(p.data.title)}</title>
  <link>${abs(`/blog/${p.id}/`)}</link>
  <guid>${abs(`/blog/${p.id}/`)}</guid>
  <pubDate>${p.data.published.toUTCString()}</pubDate>
  <description>${esc(p.data.summary)}</description>
</item>`,
  )
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>Rami GB · The Mind</title>
<link>${abs('/')}</link>
<atom:link href="${abs('/blog/rss.xml')}" rel="self" type="application/rss+xml" />
<description>Things I wonder: notes on AI, software and music.</description>
<language>en</language>
${posts[0] ? `<lastBuildDate>${posts[0].data.published.toUTCString()}</lastBuildDate>` : ''}
${items.join('\n')}
</channel>
</rss>
`
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } })
}
