/**
 * EdgeOne Pages Function — feeds API
 *
 * GET  /api/feeds  → return feeds JSON from env or default
 * POST /api/feeds  → accept new feeds JSON (for future server-side persistence)
 *
 * This is a simple passthrough that serves the static feeds.json
 * as an API endpoint for rss-robot's FEEDS_URL consumption.
 */
export default async function onRequest(context) {
  const { request } = context
  const url = new URL(request.url)

  // CORS headers for cross-origin access
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  }

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers })
  }

  if (request.method === 'GET' && url.pathname === '/api/feeds') {
    // In production, this would read from EdgeOne KV or a bound storage.
    // For now, serve the static file included in the deployment.
    const feedsData = {
      feeds: [
        { url: 'https://blog.keepke.com', feedTitle: '吾柯' },
        { url: 'https://loseu.cc', feedTitle: '强仔博客' },
        { url: 'https://blog.qydzz.cn', feedTitle: '七栀' },
        { url: 'https://www.rz.sb', feedTitle: '若志随笔' },
        { url: 'https://heitaosan.com', feedTitle: '黑桃三' },
      ],
    }
    return new Response(JSON.stringify(feedsData, null, 2), { headers })
  }

  if (request.method === 'POST' && url.pathname === '/api/feeds') {
    // Accept updated feeds data (client-side localStorage remains primary)
    try {
      const body = await request.json()
      const feeds = body.feeds || body
      if (!Array.isArray(feeds)) {
        return new Response(JSON.stringify({ error: 'Expected feeds array' }), {
          status: 400,
          headers,
        })
      }
      return new Response(JSON.stringify({ success: true, count: feeds.length }), { headers })
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid JSON' }), {
        status: 400,
        headers,
      })
    }
  }

  return new Response(JSON.stringify({ error: 'Not found' }), {
    status: 404,
    headers,
  })
}
