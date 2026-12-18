import { put, del } from '@vercel/blob';
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { json, jsonOku, cerezAl, oturumKullanici, KULLANICI_RE, OTURUM_GUN } from './_ortak.js';

const scrypt = promisify(scryptCb);
const OZEL = { access: 'private', contentType: 'application/json', addRandomSuffix: false };

const cerez = (token, maxAge) =>
  `oturum=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

// Giriş yapmış kullanıcı kim?
export async function GET(request) {
  const kullanici = await oturumKullanici(request);
  return kullanici ? json({ kullanici }) : json({ hata: 'Giriş yapılmamış.' }, 401);
}

// { islem: 'giris' | 'kayit', kullanici, sifre }
export async function POST(request) {
  const { islem, kullanici: hamAd, sifre } = await request.json().catch(() => ({}));
  const kullanici = String(hamAd || '').trim().toLowerCase();

  if (!KULLANICI_RE.test(kullanici)) {
    return json({ hata: 'Kullanıcı adı 3-24 karakter olmalı: harf, rakam, nokta, tire, alt çizgi.' }, 400);
  }
  if (typeof sifre !== 'string' || sifre.length < 6 || sifre.length > 200) {
    return json({ hata: 'Şifre en az 6 karakter olmalı.' }, 400);
  }

  const yol = `kullanicilar/${kullanici}.json`;
  try {
    if (islem === 'kayit') {
      if (await jsonOku(yol, { taze: true })) return json({ hata: 'Bu kullanıcı adı alınmış.' }, 409);
      const tuz = randomBytes(16);
      const ozet = await scrypt(sifre, tuz, 64);
      try {
        await put(yol, JSON.stringify({ tuz: tuz.toString('hex'), ozet: ozet.toString('hex'), olusturuldu: new Date().toISOString() }), OZEL);
      } catch {
        return json({ hata: 'Bu kullanıcı adı alınmış.' }, 409);
      }
    } else if (islem === 'giris') {
      const kayit = await jsonOku(yol);
      const ozet = await scrypt(sifre, Buffer.from(kayit?.tuz || '00', 'hex'), 64);
      if (!kayit || !timingSafeEqual(ozet, Buffer.from(kayit.ozet, 'hex'))) {
        return json({ hata: 'Kullanıcı adı ya da şifre yanlış.' }, 401);
      }
    } else {
      return json({ hata: 'Geçersiz işlem.' }, 400);
    }

    const token = randomBytes(32).toString('base64url');
    const bitis = Date.now() + OTURUM_GUN * 864e5;
    await put(`oturumlar/${token}.json`, JSON.stringify({ kullanici, bitis }), OZEL);
    return json({ kullanici }, 200, { 'set-cookie': cerez(token, OTURUM_GUN * 86400) });
  } catch (err) {
    console.error(err);
    return json({ hata: 'Sunucuya ulaşılamadı, biraz sonra tekrar dene.' }, 500);
  }
}

// Çıkış
export async function DELETE(request) {
  const token = cerezAl(request, 'oturum');
  if (token && /^[A-Za-z0-9_-]{43}$/.test(token)) await del(`oturumlar/${token}.json`).catch(() => {});
  return json({ tamam: true }, 200, { 'set-cookie': cerez('', 0) });
}
