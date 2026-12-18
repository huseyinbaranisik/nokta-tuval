import { get, put, list, del } from '@vercel/blob';

// Tuvalin güncel hali Blob'da durur; hiç büyümediyse repodaki baslangic.html başlangıçtır.
export const GUNCEL = 'sayfa/index.html';

export async function guncelSayfa(request) {
  const blob = await get(GUNCEL, { access: 'private', useCache: false });
  if (blob?.statusCode === 200) return new Response(blob.stream).text();
  const res = await fetch(new URL('/baslangic.html', request.url));
  return res.text();
}

export async function sayfayiKaydet(html) {
  const opts = { access: 'private', contentType: 'text/html; charset=utf-8', addRandomSuffix: false };
  await put(GUNCEL, html, { ...opts, allowOverwrite: true });
  await put(`gecmis/${new Date().toISOString()}.html`, html, opts);
}

// Tuvali başlangıca döndürür; geçmiş (gecmis/) silinmez.
export async function sifirla(request) {
  await del(GUNCEL);
  return (await fetch(new URL('/baslangic.html', request.url))).text();
}

export async function bugunkuBuyumeSayisi() {
  const gun = new Date().toISOString().slice(0, 10);
  const { blobs } = await list({ prefix: `gecmis/${gun}`, limit: 1000 });
  return blobs.length;
}
