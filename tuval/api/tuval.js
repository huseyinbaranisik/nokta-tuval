import { get, put } from '@vercel/blob';

// Tuvalin tamamı tek bir JSON: { ogeler: [...] }. Blob'da üstüne yazılır.
const YOL = 'tuval.json';
const SINIR = 500_000; // ~500 KB; görseller URL olarak tutulduğu için bol bol yeter

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

export async function GET() {
  const blob = await get(YOL, { access: 'private', useCache: false });
  if (blob?.statusCode !== 200) return json({ ogeler: [] });
  return new Response(blob.stream, {
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}

export async function PUT(request) {
  // TUVAL_SIFRE ayarlıysa kaydetmek için şifre gerekir; ayarlı değilse herkes düzenleyebilir.
  if (process.env.TUVAL_SIFRE && request.headers.get('x-tuval-sifre') !== process.env.TUVAL_SIFRE) {
    return json({ hata: 'Şifre gerekli.', sifreGerekli: true }, 401);
  }

  const govde = await request.text();
  if (govde.length > SINIR) return json({ hata: 'Tuval çok büyüdü.' }, 413);

  let veri;
  try {
    veri = JSON.parse(govde);
  } catch {
    return json({ hata: 'Geçersiz veri.' }, 400);
  }
  if (!Array.isArray(veri?.ogeler)) return json({ hata: 'Geçersiz veri.' }, 400);

  await put(YOL, JSON.stringify({ ogeler: veri.ogeler, kaydedildi: new Date().toISOString() }), {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
  });
  return json({ tamam: true });
}
