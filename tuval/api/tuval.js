import { put } from '@vercel/blob';
import { json, jsonOku, oturumKullanici } from './_ortak.js';

// Her kullanıcının tuvali ayrı: tuvaller/<kullanici>.json = { ogeler: [...], zemin: {...} }
const SINIR = 500_000;
const TIPLER = new Set(['pano', 'metin', 'not', 'liste', 'baglanti', 'gorsel', 'geri_sayim', 'saat', 'hava']);

export async function GET(request) {
  const kullanici = await oturumKullanici(request);
  if (!kullanici) return json({ hata: 'Giriş yapılmamış.' }, 401);
  try {
    const veri = await jsonOku(`tuvaller/${kullanici}.json`, { taze: true });
    return json(veri ?? { ogeler: [] });
  } catch (err) {
    console.error(err);
    return json({ hata: 'Tuval okunamadı.' }, 500);
  }
}

export async function PUT(request) {
  const kullanici = await oturumKullanici(request);
  if (!kullanici) return json({ hata: 'Giriş yapılmamış.' }, 401);

  const govde = await request.text();
  if (govde.length > SINIR) return json({ hata: 'Tuval çok büyüdü.' }, 413);

  let veri;
  try {
    veri = JSON.parse(govde);
  } catch {
    return json({ hata: 'Geçersiz veri.' }, 400);
  }
  const ogeler = Array.isArray(veri?.ogeler) ? veri.ogeler : null;
  if (!ogeler || ogeler.length > 300 || !ogeler.every((o) => o && TIPLER.has(o.tip))) {
    return json({ hata: 'Geçersiz veri.' }, 400);
  }
  const zemin = veri.zemin && typeof veri.zemin === 'object'
    ? { desen: String(veri.zemin.desen || '').slice(0, 20), renk: String(veri.zemin.renk || '').slice(0, 20) }
    : undefined;

  try {
    await put(`tuvaller/${kullanici}.json`, JSON.stringify({ ogeler, zemin, kaydedildi: new Date().toISOString() }), {
      access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true,
    });
    return json({ tamam: true });
  } catch (err) {
    console.error(err);
    return json({ hata: 'Kaydedilemedi.' }, 500);
  }
}
