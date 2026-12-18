// Niyet → kutu. Yapay zeka yok: istek, kayıtlı parça kataloğuna anahtar kelimelerle eşlenir.
// Saf fonksiyonlar; tarayıcı ve testler (test/golden.test.mjs) aynı kodu kullanır.

export const KATALOG = ['pano', 'metin', 'not', 'liste', 'baglanti', 'gorsel', 'geri_sayim', 'saat', 'hava'];

const AYLAR = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];

export const SAAT_DILIMLERI = {
  istanbul: 'Europe/Istanbul', ankara: 'Europe/Istanbul', izmir: 'Europe/Istanbul', bursa: 'Europe/Istanbul',
  londra: 'Europe/London', paris: 'Europe/Paris', berlin: 'Europe/Berlin', amsterdam: 'Europe/Amsterdam',
  roma: 'Europe/Rome', madrid: 'Europe/Madrid', moskova: 'Europe/Moscow', dubai: 'Asia/Dubai',
  tokyo: 'Asia/Tokyo', pekin: 'Asia/Shanghai', seul: 'Asia/Seoul', sidney: 'Australia/Sydney',
  'new york': 'America/New_York', 'los angeles': 'America/Los_Angeles', 'san francisco': 'America/Los_Angeles',
  toronto: 'America/Toronto', dublin: 'Europe/Dublin',
};

export const RENK_ADLARI = {
  not: { sarı: '#fff3b0', pembe: '#ffd9e0', yeşil: '#d7f5dd', mavi: '#d9ecff', turuncu: '#ffe3c2' },
  pano: { mavi: '#eef3ff', yeşil: '#eefbf1', turuncu: '#fff1ec', mor: '#f4efff', gri: '#f3f3f0' },
};

const kucuk = (s) => s.toLocaleLowerCase('tr-TR');
const buyukIlk = (s) => (s ? s[0].toLocaleUpperCase('tr-TR') + s.slice(1) : s);
const iki = (n) => String(n).padStart(2, '0');
const yerelIso = (d) => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}T${iki(d.getHours())}:${iki(d.getMinutes())}`;
const URL_RE = /https?:\/\/[^\s"'<>]+/i;

// "15 ocak", "15.01.2027", "2027-01-15", "yarın", "haftaya", "3 gün sonra" (+ "saat 9", "09:30")
export function tarihBul(metin, simdi = new Date()) {
  const s = kucuk(metin);
  let d = null;
  let eslesen = [];
  let m;
  if ((m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/))) {
    d = new Date(+m[1], +m[2] - 1, +m[3]); eslesen.push(m[0]);
  } else if ((m = s.match(/(\d{1,2})[./](\d{1,2})[./](\d{4})/))) {
    d = new Date(+m[3], +m[2] - 1, +m[1]); eslesen.push(m[0]);
  } else if ((m = s.match(new RegExp(`(\\d{1,2})\\s+(${AYLAR.join('|')})(?:\\s+(\\d{4}))?`)))) {
    const yil = m[3] ? +m[3] : simdi.getFullYear();
    d = new Date(yil, AYLAR.indexOf(m[2]), +m[1]);
    if (!m[3] && d < new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate())) d.setFullYear(yil + 1);
    eslesen.push(m[0]);
  } else if ((m = s.match(/(\d+)\s*gün\s*sonra/))) {
    d = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + +m[1]); eslesen.push(m[0]);
  } else if ((m = s.match(/yarın/))) {
    d = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + 1); eslesen.push(m[0]);
  } else if ((m = s.match(/haftaya/))) {
    d = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + 7); eslesen.push(m[0]);
  }
  if (!d || isNaN(d)) return null;

  let sa = 9, dk = 0;
  if ((m = s.match(/saat\s*(\d{1,2})(?:[:.](\d{2}))?(?:'?[a-zçğıöşü]*)?/))) {
    sa = +m[1]; dk = +(m[2] || 0); eslesen.push(m[0]);
  } else if ((m = s.match(/(?<![\p{L}\d])(\d{1,2}):(\d{2})(?![\p{L}\d])/u))) {
    sa = +m[1]; dk = +m[2]; eslesen.push(m[0]);
  }
  if (sa > 23 || dk > 59) return null;
  d.setHours(sa, dk, 0, 0);
  return { iso: yerelIso(d), eslesen };
}

const DOLGU = /(?<![\p{L}\d])(koy|ekle|yap|oluştur|göster|bir|için|lütfen|bana|benim|tane)(?![\p{L}\d])/gu;

function temizle(s, ...cikar) {
  let t = kucuk(s);
  for (const c of cikar) t = t.split(c).join(' ');
  return t.replace(DOLGU, ' ').replace(/[:,.!?]+$/g, '').replace(/\s+/g, ' ').trim();
}

function sehirBul(metin, ...cikar) {
  const t = temizle(metin, ...cikar)
    .replace(/'[a-zçğıöşü]+/g, '')
    .replace(/(?<![\p{L}\d])(hava|durumu|durum|nasıl|bugün|yarın|saati|saat|şu an|şimdi|kaç|de|da|te|ta)(?![\p{L}\d])/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!t) return null;
  return t.split(' ').map(buyukIlk).join(' ');
}

const ikiNoktaSonrasi = (metin) => {
  const i = metin.indexOf(':');
  return i >= 0 ? metin.slice(i + 1).trim() : null;
};
const maddelereAyir = (s) => s.split(/,|;|\s+ve\s+/).map((x) => x.trim()).filter(Boolean);

/** İstekten kutu tanımı üretir; anlaşılamazsa null. */
export function niyettenKutu(metin, simdi = new Date()) {
  if (typeof metin !== 'string') return null;
  const ham = metin.trim();
  if (!ham || ham.length > 300) return null;
  const s = kucuk(ham);

  if (/geri\s*sayım|sayaç|kaç gün kaldı/.test(s)) {
    const tarih = tarihBul(ham, simdi);
    const hedef = tarih?.iso ?? yerelIso(new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + 7, 9));
    const baslik = temizle(ham, ...(tarih?.eslesen ?? []), 'geri sayım', 'geri sayımı', 'sayaç', 'kaç gün kaldı');
    return { tip: 'geri_sayim', baslik: buyukIlk(baslik) || 'Geri sayım', hedef, baslangic: yerelIso(simdi), cubuk: /çubu|ilerleme/.test(s) };
  }
  if (/(?<![\p{L}\d])hava(?![\p{L}\d])/u.test(s)) {
    return { tip: 'hava', sehir: sehirBul(ham) || 'İstanbul' };
  }
  if (/(?<![\p{L}\d])saat(i|ini)?(?![\p{L}\d])|(?<![\p{L}\d])kaç(?![\p{L}\d]).*(?<![\p{L}\d])saat/u.test(s)) {
    const sehir = sehirBul(ham);
    const tz = sehir ? SAAT_DILIMLERI[kucuk(sehir)] : null;
    return { tip: 'saat', sehir: sehir || 'Yerel saat', tz: tz || null };
  }
  if (/yapılacak|to\s*-?\s*do|(?<![\p{L}\d])liste|görevler/u.test(s)) {
    const sonrasi = ikiNoktaSonrasi(ham);
    const once = sonrasi != null ? ham.slice(0, ham.indexOf(':')) : ham;
    let baslik = buyukIlk(temizle(once));
    if (/yapılacak/.test(s) && !/:/.test(s)) baslik = /bugün/.test(s) ? 'Bugün yapılacaklar' : 'Yapılacaklar';
    const maddeler = sonrasi ? maddelereAyir(sonrasi) : [];
    return { tip: 'liste', baslik: baslik || 'Liste', maddeler: (maddeler.length ? maddeler : ['']).map((m) => ({ m, ok: false })) };
  }
  const url = ham.match(URL_RE)?.[0];
  if (/görsel|resim|fotoğraf|foto/.test(s)) {
    return url ? { tip: 'gorsel', url } : { hata: 'Görsel için bir adres yaz, örn. "görsel https://…/resim.jpg"' };
  }
  if (url || /bağlantı|(?<![\p{L}\d])link(?![\p{L}\d])|site/u.test(s)) {
    if (!url) return { hata: 'Bağlantı için bir adres yaz, örn. "bağlantı https://github.com"' };
    const etiket = temizle(ham.replace(url, ''), 'bağlantısı', 'bağlantı', 'linki', 'link', 'sitesi', 'site')
      .replace(/^(ya|ye|a|e)(?![\p{L}\d])/u, '').trim();
    return { tip: 'baglanti', url, etiket: buyukIlk(etiket) || new URL(url).hostname };
  }
  if (/(?<![\p{L}\d])pano(su|yu)?(?![\p{L}\d])|(?<![\p{L}\d])bölüm(?![\p{L}\d])/u.test(s)) {
    const baslik = ikiNoktaSonrasi(ham) ?? temizle(ham, 'panosu', 'panoyu', 'pano', 'bölüm');
    return { tip: 'pano', baslik: buyukIlk(baslik) || 'Pano' };
  }
  if (/(?<![\p{L}\d])not(?![\p{L}\d])|hatırlat|unutma/u.test(s)) {
    const metin2 = ikiNoktaSonrasi(ham) ?? (/unutma|hatırlat/.test(s) ? ham : temizle(ham, 'not al', 'not'));
    return { tip: 'not', metin: buyukIlk(metin2) };
  }
  if (/başlık|yazı|metin/.test(s)) {
    const metin2 = ikiNoktaSonrasi(ham) ?? temizle(ham, 'başlık', 'yazısı', 'yazı', 'metin');
    return { tip: 'metin', metin: buyukIlk(metin2) };
  }
  return null;
}

/** Var olan kutuyu istekle değiştirir: { degisiklik } | { sil: true } | { hata } | null */
export function niyetleDuzenle(o, metin, simdi = new Date()) {
  if (!o || typeof metin !== 'string' || !metin.trim()) return null;
  const ham = metin.trim();
  const s = kucuk(ham);
  const url = ham.match(URL_RE)?.[0];

  if (o.tip === 'liste' && /tamamlan|bitenleri|bitmiş/.test(s) && /sil|temizle|kaldır/.test(s)) {
    return { degisiklik: { maddeler: o.maddeler.filter((m) => !m.ok) } };
  }
  if (o.tip === 'geri_sayim' && /çubu|ilerleme/.test(s)) {
    return { degisiklik: { cubuk: !/kaldır|gizle|çıkar|sil/.test(s) } };
  }
  if (/^(sil|kaldır|kutuyu sil|bunu sil)$/.test(s)) return { sil: true };
  if (/büyüt/.test(s)) return { degisiklik: { w: Math.round(o.w * 1.25), h: Math.round(o.h * 1.25) } };
  if (/küçült/.test(s)) return { degisiklik: { w: Math.max(140, Math.round(o.w * 0.8)), h: Math.max(60, Math.round(o.h * 0.8)) } };

  const renkler = RENK_ADLARI[o.tip];
  if (renkler) {
    const ad = Object.keys(renkler).find((r) => s.includes(r));
    if (ad) return { degisiklik: { renk: renkler[ad] } };
  }
  const baslikYeni = ham.match(/(?:başlık|adı|ismi)\s*:?\s*(.+)$/i)?.[1]?.trim();

  switch (o.tip) {
    case 'geri_sayim': {
      const tarih = tarihBul(ham, simdi);
      if (tarih || baslikYeni) {
        return { degisiklik: { ...(tarih && { hedef: tarih.iso }), ...(baslikYeni && { baslik: buyukIlk(baslikYeni) }) } };
      }
      break;
    }
    case 'liste': {
      if (baslikYeni) return { degisiklik: { baslik: buyukIlk(baslikYeni) } };
      if (/ekle/.test(s)) {
        const kaynak = ikiNoktaSonrasi(ham) ?? ham.replace(/ekle\w*/i, '');
        const yeni = maddelereAyir(kaynak).map((m) => ({ m, ok: false }));
        if (yeni.length) return { degisiklik: { maddeler: [...o.maddeler.filter((m) => m.m.trim()), ...yeni] } };
      }
      break;
    }
    case 'hava': {
      const sehir = sehirBul(ham, 'yap', 'değiştir', 'olsun');
      if (sehir) return { degisiklik: { sehir, lat: null, lon: null } };
      break;
    }
    case 'saat': {
      const sehir = sehirBul(ham, 'yap', 'değiştir', 'olsun');
      if (sehir) return { degisiklik: { sehir, tz: SAAT_DILIMLERI[kucuk(sehir)] || null } };
      break;
    }
    case 'not':
    case 'metin': {
      const yeni = ikiNoktaSonrasi(ham);
      if (yeni) return { degisiklik: { metin: yeni } };
      break;
    }
    case 'pano':
      if (baslikYeni || ikiNoktaSonrasi(ham)) return { degisiklik: { baslik: baslikYeni || ikiNoktaSonrasi(ham) } };
      break;
    case 'baglanti':
    case 'gorsel':
      if (url) return { degisiklik: { url } };
      if (o.tip === 'baglanti' && baslikYeni) return { degisiklik: { etiket: baslikYeni } };
      break;
  }
  if (/(?<![\p{L}\d])(sil|kaldır)(?![\p{L}\d])/u.test(s)) return { sil: true };
  return null;
}
