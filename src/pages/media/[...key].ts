import type { APIRoute } from 'astro';
import publicMedia from '../../data/public-media.json';

export const prerender = false;

const allowed = new Set(publicMedia);

// Only published objects can be accessed through the public media route.
const serve: APIRoute = async ({ params, request, locals }) => {
  const key = params.key;
  if (!key || !allowed.has(key)) return new Response('Não encontrado', { status: 404 });

  const bucket = locals.runtime.env.MEDIA_BUCKET;
  const object = await bucket.head(key);
  if (!object) return new Response('Não encontrado', { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('ETag', object.httpEtag);
  headers.set('Accept-Ranges', 'bytes');
  headers.set('X-Content-Type-Options', 'nosniff');
  // Names may be reused when media is updated; do not cache them indefinitely.
  headers.set('Cache-Control', 'public, max-age=3600');
  headers.set('Content-Length', String(object.size));

  if (request.headers.get('if-none-match') === object.httpEtag) {
    return new Response(null, { status: 304, headers });
  }
  if (request.method === 'HEAD') return new Response(null, { headers });

  const rangeHeader = request.headers.get('range');
  const ifRange = request.headers.get('if-range');
  const match = rangeHeader && (!ifRange || ifRange === object.httpEtag)
    ? /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim())
    : null;
  let range: { offset: number; length: number } | undefined;
  if (match && (match[1] || match[2])) {
    const start = match[1] ? Number(match[1]) : Math.max(0, object.size - Number(match[2]));
    const end = match[1] && match[2] ? Math.min(Number(match[2]), object.size - 1) : object.size - 1;
    if (start >= object.size || start > end || (!match[1] && Number(match[2]) === 0)) {
      headers.set('Content-Range', `bytes */${object.size}`);
      headers.delete('Content-Length');
      return new Response(null, { status: 416, headers });
    }
    range = { offset: start, length: end - start + 1 };
    headers.set('Content-Range', `bytes ${start}-${end}/${object.size}`);
    headers.set('Content-Length', String(range.length));
  }

  const data = await bucket.get(key, range ? { range } : undefined);
  if (!data) return new Response('Não encontrado', { status: 404 });
  return new Response(data.body, { status: range ? 206 : 200, headers });
};

export const GET = serve;
export const HEAD = serve;
