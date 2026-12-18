import { get, put, list } from '@vercel/blob';

// Her büyüme yeni bir sürüm olarak saklanır; üstüne yazma yok, çünkü Blob aynı adı önbellekte tutuyor.
// Ad = ters zaman damgası, böylece list() en yeniyi ilk verir.
const ONEK = 'surum/';
const ad = () => `${ONEK}${String(9_999_999_999_999 - Date.now()).padStart(13, '0')}.html`;
const OPTS = { access: 'private', contentType: 'text/html; charset=utf-8', addRandomSuffix: false };

async function baslangic(request) {
  return (await fetch(new URL('/baslangic.html', request.url))).text();
}

export async function guncelSayfa(request) {
  const { blobs } = await list({ prefix: ONEK, limit: 1 });
  if (blobs.length) {
    const blob = await get(blobs[0].url, { access: 'private' });
    if (blob?.statusCode === 200) return new Response(blob.stream).text();
  }
  return baslangic(request);
}

export async function sayfayiKaydet(html) {
  await put(ad(), html, OPTS);
}

// Tuvali başlangıca döndürür; eski sürümler silinmez.
export async function sifirla(request) {
  const html = await baslangic(request);
  await put(ad(), html, OPTS);
  return html;
}

export async function bugunkuBuyumeSayisi() {
  const gun = new Date().toISOString().slice(0, 10);
  const { blobs } = await list({ prefix: ONEK, limit: 100 });
  return blobs.filter((b) => new Date(b.uploadedAt).toISOString().startsWith(gun)).length;
}
