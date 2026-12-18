import { get } from '@vercel/blob';

export const OTURUM_GUN = 30;

export const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers },
  });

/** Blob'daki özel bir JSON dosyasını okur; yoksa null. */
export async function jsonOku(yol, { taze = false } = {}) {
  const blob = await get(yol, { access: 'private', useCache: !taze });
  if (blob?.statusCode !== 200) return null;
  try {
    return JSON.parse(await new Response(blob.stream).text());
  } catch {
    return null;
  }
}

export const KULLANICI_RE = /^[a-z0-9_.-]{3,24}$/;

export function cerezAl(request, ad) {
  const satir = request.headers.get('cookie') || '';
  for (const parca of satir.split(';')) {
    const [k, ...v] = parca.trim().split('=');
    if (k === ad) return decodeURIComponent(v.join('='));
  }
  return null;
}

/** Çerezdeki oturumdan kullanıcı adını döner; geçersizse null. */
export async function oturumKullanici(request) {
  const token = cerezAl(request, 'oturum');
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const oturum = await jsonOku(`oturumlar/${token}.json`);
  if (!oturum || Date.now() > oturum.bitis) return null;
  return KULLANICI_RE.test(oturum.kullanici) ? oturum.kullanici : null;
}
