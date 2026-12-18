import { guncelSayfa } from './_sayfa.js';

export async function GET(request) {
  const html = await guncelSayfa(request);
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
  });
}
