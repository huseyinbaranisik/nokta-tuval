import { niyettenKutu, niyetleDuzenle } from './niyet.js';

// ================= Sabitler =================
const $ = (s) => document.querySelector(s);
const tuval = $('#tuval');
const nokta = $('.nokta');
const pencere = $('#pencere');
const ipucu = $('.ipucu');
const durum = $('.hesap .durum');
const istekForm = $('.istek');
const istekGirdi = istekForm.elements.istek;
const seciliKutu = $('.secili');

const RENKLER = { pano: ['#eef3ff', '#eefbf1', '#fff1ec', '#f4efff', '#f3f3f0'], not: ['#fff3b0', '#ffd9e0', '#d7f5dd', '#d9ecff', '#ffe3c2'] };
const BOYUT = {
  pano: [520, 360], metin: [260, 80], not: [200, 180], liste: [240, 200], baglanti: [240, 64],
  gorsel: [300, 220], geri_sayim: [260, 140], saat: [220, 120], hava: [240, 130],
};
const AD = {
  pano: 'Pano', metin: 'Metin', not: 'Not', liste: 'Liste', baglanti: 'Bağlantı', gorsel: 'Görsel',
  geri_sayim: 'Geri sayım', saat: 'Saat', hava: 'Hava durumu',
};
const ZEMIN_RENKLERI = ['#fbfbf9', '#f0f0ed', '#eef3f9', '#eff6ee', '#fbf1f1', '#f7f1e6'];
const DUZENLE_ORNEKLERI = {
  geri_sayim: ['ilerleme çubuğu ekle', 'tarih 20 ocak saat 10', 'büyüt'],
  liste: ['süt, ekmek ekle', 'tamamlananları temizle', 'başlık: Hafta sonu'],
  hava: ['Ankara yap', 'küçült'],
  saat: ['Londra yap', 'büyüt'],
  not: ['pembe yap', 'yaz: yarın 10:00 toplantı'],
  pano: ['yeşil yap', 'başlık: Okul'],
  metin: ['yaz: Merhaba', 'büyüt'],
  baglanti: ['adres https://github.com', 'başlık: GitHub'],
  gorsel: ['adres https://…/resim.jpg', 'küçült'],
};
const OLUSTUR_ORNEKLERI = [...istekForm.querySelectorAll('.ornekler button')].map((b) => b.textContent);
const TASINMAZ = ['kutu', 'tik', 'son'];

// ================= Durum =================
let kullanici = null;
let yerel = false;       // sunucu yoksa (dosyadan açıldıysa) localStorage
let yuklendi = false;    // tuval okunamadıysa üzerine yazma
let ogeler = [];
let zemin = { desen: 'noktali', renk: ZEMIN_RENKLERI[0] };
let enUst = 10;
let duzenlenen = null;
let bekleyen = null;     // önizlemedeki kutu

// ================= Yardımcılar =================
const el = (etiket, ozellik = {}, ...cocuklar) => {
  const e = document.createElement(etiket);
  for (const [k, v] of Object.entries(ozellik)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && typeof v !== 'string') e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...cocuklar);
  return e;
};

let bildirimZaman;
function bildir(mesaj, { hata = false, sure = 3500 } = {}) {
  const b = $('.bildirim');
  b.textContent = mesaj;
  b.classList.toggle('hata', hata);
  b.hidden = false;
  clearTimeout(bildirimZaman);
  bildirimZaman = setTimeout(() => (b.hidden = true), sure);
}

async function istek(url, secenek = {}, ms = 10000) {
  return fetch(url, { ...secenek, signal: AbortSignal.timeout(ms) });
}

const guvenliUrl = (u) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : null; } catch { return null; } };
const urlSor = (mesaj, varsayilan = 'https://') => {
  const girilen = prompt(mesaj, varsayilan);
  if (girilen === null) return undefined;
  const url = guvenliUrl(girilen.trim());
  if (!url) bildir('Geçerli bir http(s) adresi gir.', { hata: true });
  return url || undefined;
};
const iki = (n) => String(n).padStart(2, '0');
const yerelIso = (d) => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}T${iki(d.getHours())}:${iki(d.getMinutes())}`;

// ================= Kayıt =================
let kayitZaman;
function kaydet() {
  if (!yuklendi) return;
  durum.textContent = 'Kaydediliyor…';
  clearTimeout(kayitZaman);
  kayitZaman = setTimeout(gonder, 600);
}

const disaAktar = () => JSON.stringify({ ogeler, zemin }, (k, v) => (TASINMAZ.includes(k) ? undefined : v));

async function gonder() {
  if (yerel) {
    localStorage.setItem('nokta-yerel', disaAktar());
    durum.textContent = 'Bu cihazda kayıtlı';
    return;
  }
  try {
    const res = await istek('/api/tuval', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: disaAktar() });
    if (res.status === 401) return oturumBitti();
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).hata || 'Kaydedilemedi');
    durum.textContent = 'Kaydedildi';
    nokta.classList.remove('hata');
  } catch (err) {
    durum.textContent = 'Kaydedilemedi';
    nokta.classList.add('hata');
    bildir(err.name === 'TimeoutError' ? 'Kaydetme zaman aşımına uğradı, değişiklik tekrar denenecek.' : 'Kaydedilemedi. İnternet bağlantını kontrol et.', { hata: true });
    clearTimeout(kayitZaman);
    kayitZaman = setTimeout(gonder, 8000);
  }
}

function oturumBitti() {
  bildir('Oturumun sona erdi, tekrar giriş yap.', { hata: true, sure: 6000 });
  setTimeout(() => location.reload(), 1500);
}

// ================= Kutular =================
const duzenlenebilir = (deger, bos, degisince) =>
  el('div', { contenteditable: 'plaintext-only', 'data-bos': bos, oninput: (e) => { degisince(e.target.innerText); kaydet(); } }, deger || '');

function ciz(o) {
  const kutu = el('div', { class: `oge oge-${o.tip}` });
  kutu.style.cssText = `left:${o.x}px;top:${o.y}px;width:${o.w}px;height:${o.h}px;z-index:${o.tip === 'pano' ? 1 : o.z || 10}`;
  if (o.renk) kutu.style.setProperty('--renk', o.renk);

  const tutamak = el('div', { class: 'tutamak' }, el('span', {}, AD[o.tip]));
  if (RENKLER[o.tip]) tutamak.append(el('button', { title: 'Renk', 'aria-label': 'Renk değiştir', onclick: () => {
    const liste = RENKLER[o.tip];
    o.renk = liste[(liste.indexOf(o.renk) + 1) % liste.length];
    kutu.style.setProperty('--renk', o.renk); kaydet();
  } }, '◐'));
  tutamak.append(
    el('button', { title: 'İstekle düzenle', 'aria-label': 'İstekle düzenle', onclick: () => duzenlemeyeAl(o) }, '✎'),
    el('button', { title: 'Sil', 'aria-label': 'Sil', onclick: () => sil(o) }, '×'),
  );

  const icerik = el('div', { class: 'icerik' });
  try {
    icerikDoldur(o, icerik);
  } catch {
    icerik.replaceChildren(el('div', { class: 'hata' }, 'Bu kutu gösterilemedi.'));
  }
  kutu.append(tutamak, icerik);
  surukle(o, kutu, tutamak);

  kutu.addEventListener('pointerdown', () => {
    if (o.tip === 'pano') return;
    o.z = ++enUst; kutu.style.zIndex = o.z;
  });
  new ResizeObserver(() => {
    const w = Math.round(kutu.offsetWidth), h = Math.round(kutu.offsetHeight);
    if (w && h && (w !== o.w || h !== o.h)) { o.w = w; o.h = h; if (!o.onizleme) kaydet(); }
  }).observe(kutu);

  if (duzenlenen === o) kutu.classList.add('duzenleniyor');
  o.kutu = kutu;
  tuval.append(kutu);
  o.tik?.();
}

function yenidenCiz(o) { o.kutu?.remove(); o.tik = null; ciz(o); }

function sil(o) {
  ogeler = ogeler.filter((x) => x !== o);
  o.kutu?.remove();
  if (duzenlenen === o) duzenlemeyiBitir();
  kaydet();
}

function icerikDoldur(o, icerik) {
  switch (o.tip) {
    case 'pano': {
      const b = duzenlenebilir(o.baslik, 'Pano başlığı', (v) => (o.baslik = v));
      b.classList.add('baslik');
      icerik.append(b);
      break;
    }
    case 'metin':
      icerik.append(duzenlenebilir(o.metin, 'Bir şeyler yaz…', (v) => (o.metin = v)));
      break;
    case 'not':
      icerik.append(duzenlenebilir(o.metin, 'Not…', (v) => (o.metin = v)));
      break;
    case 'liste': {
      o.maddeler ??= [{ m: '', ok: false }];
      const baslik = duzenlenebilir(o.baslik, 'Liste', (v) => (o.baslik = v));
      baslik.classList.add('baslik');
      const maddeler = el('div');
      const maddeleriCiz = (odak) => {
        if (!o.maddeler.length) o.maddeler.push({ m: '', ok: false });
        maddeler.replaceChildren(...o.maddeler.map((m, i) => {
          const yazi = duzenlenebilir(m.m, 'Madde', (v) => (m.m = v));
          yazi.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              o.maddeler.splice(i + 1, 0, { m: '', ok: false });
              maddeleriCiz(i + 1); kaydet();
            } else if (e.key === 'Backspace' && !yazi.innerText.trim() && o.maddeler.length > 1) {
              e.preventDefault();
              o.maddeler.splice(i, 1);
              maddeleriCiz(Math.max(0, i - 1)); kaydet();
            }
          });
          return el('div', { class: 'madde' + (m.ok ? ' bitti' : '') },
            el('input', { type: 'checkbox', checked: m.ok, 'aria-label': 'Tamamlandı', onchange: (e) => {
              m.ok = e.target.checked; e.target.parentElement.classList.toggle('bitti', m.ok); kaydet();
            } }),
            yazi);
        }));
        if (odak != null) {
          const hedef = maddeler.children[odak]?.querySelector('[contenteditable]');
          if (hedef) { hedef.focus(); getSelection().selectAllChildren(hedef); getSelection().collapseToEnd(); }
        }
      };
      maddeleriCiz();
      icerik.append(baslik, maddeler);
      break;
    }
    case 'baglanti':
      icerik.append(el('a', { href: o.url, target: '_blank', rel: 'noopener noreferrer' }, o.etiket || new URL(o.url).hostname));
      break;
    case 'gorsel': {
      const img = el('img', { src: o.url, alt: '' });
      img.addEventListener('error', () => icerik.replaceChildren(el('div', { class: 'hata', style: 'padding:0 12px' }, 'Görsel yüklenemedi. ✎ ile adresi değiştir.')));
      icerik.append(img);
      break;
    }
    case 'geri_sayim': {
      const baslik = duzenlenebilir(o.baslik, 'Geri sayım', (v) => (o.baslik = v));
      baslik.classList.add('baslik');
      const buyuk = el('div', { class: 'buyuk' });
      const alt = el('div', { class: 'kucuk' });
      const cubuk = el('div', { class: 'cubuk', hidden: !o.cubuk }, el('div'));
      icerik.append(baslik, buyuk, alt, cubuk);
      const hedef = new Date(o.hedef);
      const bas = new Date(o.baslangic || o.hedef);
      alt.textContent = isNaN(hedef) ? 'Tarih geçersiz. ✎ ile tarih ver.' :
        hedef.toLocaleString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long', hour: '2-digit', minute: '2-digit' });
      o.tik = () => {
        if (isNaN(hedef)) { buyuk.textContent = '—'; return; }
        const kalan = hedef - Date.now();
        if (kalan <= 0) buyuk.textContent = 'Süre doldu';
        else {
          const g = Math.floor(kalan / 864e5), sa = Math.floor(kalan / 36e5) % 24, dk = Math.floor(kalan / 6e4) % 60, sn = Math.floor(kalan / 1e3) % 60;
          buyuk.textContent = `${g} gün ${iki(sa)}:${iki(dk)}:${iki(sn)}`;
        }
        const oran = Math.min(1, Math.max(0, (Date.now() - bas) / (hedef - bas || 1)));
        cubuk.firstChild.style.width = (oran * 100).toFixed(1) + '%';
      };
      break;
    }
    case 'saat': {
      const buyuk = el('div', { class: 'buyuk' });
      const alt = el('div', { class: 'kucuk' });
      icerik.append(el('div', { class: 'baslik' }, o.sehir || 'Yerel saat'), buyuk, alt);
      let saatBicim, tarihBicim;
      try {
        saatBicim = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: o.tz || undefined });
        tarihBicim = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long', timeZone: o.tz || undefined });
      } catch {
        saatBicim = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        tarihBicim = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
      }
      o.tik = () => {
        const simdi = new Date();
        buyuk.textContent = saatBicim.format(simdi);
        alt.textContent = tarihBicim.format(simdi) + (o.tz ? '' : o.sehir && o.sehir !== 'Yerel saat' ? ' · saat dilimi bilinmiyor, yerel saat' : '');
      };
      break;
    }
    case 'hava':
      havaCiz(o, icerik);
      break;
  }
}

// ---------- Hava durumu (Open-Meteo, anahtarsız) ----------
const HAVA_KODLARI = [
  [[0], '☀', 'Açık'], [[1, 2], '⛅', 'Parçalı bulutlu'], [[3], '☁', 'Kapalı'], [[45, 48], '🌫', 'Sisli'],
  [[51, 53, 55, 56, 57], '🌦', 'Çisenti'], [[61, 63, 65, 66, 67, 80, 81, 82], '🌧', 'Yağmurlu'],
  [[71, 73, 75, 77, 85, 86], '❄', 'Karlı'], [[95, 96, 99], '⛈', 'Fırtına'],
];
const havaKodu = (k) => HAVA_KODLARI.find(([kodlar]) => kodlar.includes(k)) ?? [[], '·', 'Bilinmiyor'];

async function havaCiz(o, icerik) {
  icerik.replaceChildren(el('div', { class: 'baslik' }, o.sehir || 'Hava'), el('div', { class: 'kucuk' }, 'Yükleniyor…'));
  try {
    if (o.lat == null || o.lon == null) {
      const r = await istek(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=tr&name=${encodeURIComponent(o.sehir || 'İstanbul')}`);
      const yer = (await r.json()).results?.[0];
      if (!yer) throw new Error(`"${o.sehir}" bulunamadı. ✎ ile başka bir şehir yaz.`);
      Object.assign(o, { lat: yer.latitude, lon: yer.longitude, sehir: yer.name });
      if (!o.onizleme) kaydet();
    }
    const r = await istek(`https://api.open-meteo.com/v1/forecast?latitude=${o.lat}&longitude=${o.lon}&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto`);
    if (!r.ok) throw new Error('Hava durumu servisi yanıt vermedi.');
    const c = (await r.json()).current;
    const [, ikon, ad] = havaKodu(c.weather_code);
    icerik.replaceChildren(
      el('div', { class: 'baslik' }, o.sehir),
      el('div', { class: 'hava-satir' }, el('span', { class: 'ikon' }, ikon), el('span', { class: 'buyuk' }, `${Math.round(c.temperature_2m)}°`)),
      el('div', { class: 'kucuk' }, `${ad} · rüzgâr ${Math.round(c.wind_speed_10m)} km/sa`),
    );
  } catch (err) {
    const mesaj = err.name === 'TimeoutError' ? 'Hava durumu zaman aşımına uğradı.' : err.message.startsWith('"') ? err.message : 'Hava durumu alınamadı.';
    icerik.replaceChildren(el('div', { class: 'baslik' }, o.sehir || 'Hava'),
      el('div', { class: 'hata' }, mesaj, el('button', { onclick: () => havaCiz(o, icerik) }, 'Tekrar dene')));
  }
}
setInterval(() => document.querySelectorAll('.oge-hava').forEach((k) => {
  const o = ogeler.find((x) => x.kutu === k);
  if (o) havaCiz(o, k.querySelector('.icerik'));
}), 15 * 60 * 1000);
setInterval(() => ogeler.forEach((o) => o.tik?.()), 1000);

// ---------- Sürükleme ----------
function surukle(o, kutu, tutamak) {
  tutamak.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    e.preventDefault();
    tutamak.setPointerCapture(e.pointerId);
    const bx = e.clientX - o.x, by = e.clientY - o.y;
    kutu.classList.add('surukleniyor');
    const hareket = (e) => {
      o.x = Math.max(0, Math.min(4000 - 60, Math.round(e.clientX - bx)));
      o.y = Math.max(0, Math.min(3000 - 30, Math.round(e.clientY - by)));
      kutu.style.left = o.x + 'px'; kutu.style.top = o.y + 'px';
    };
    const birak = () => {
      kutu.classList.remove('surukleniyor');
      tutamak.removeEventListener('pointermove', hareket);
      tutamak.removeEventListener('pointerup', birak);
      if (!o.onizleme) kaydet();
    };
    tutamak.addEventListener('pointermove', hareket);
    tutamak.addEventListener('pointerup', birak);
  });
}

// ================= Önizleme: "Saklayayım mı?" =================
// Görünen alanda (panelin solunda) başka kutuya değmeyen ilk yeri bulur.
function bosYerBul(w, h) {
  const bosluk = 16, adim = 22;
  const solSinir = scrollX + 32, ustSinir = scrollY + 64;
  const sagSinir = scrollX + innerWidth - (pencere.hidden ? 32 : 340) - w;
  const altSinir = scrollY + innerHeight - 32 - h;
  const cakisir = (x, y) => ogeler.some((o) => o.tip !== 'pano' &&
    x < o.x + o.w + bosluk && x + w + bosluk > o.x && y < o.y + o.h + bosluk && y + h + bosluk > o.y);
  for (let y = ustSinir; y <= altSinir; y += adim) {
    for (let x = solSinir; x <= sagSinir; x += adim) if (!cakisir(x, y)) return [x, y];
  }
  return [scrollX + innerWidth / 2 - w / 2 + (Math.random() - 0.5) * 80, scrollY + innerHeight / 2 - h / 2 + (Math.random() - 0.5) * 80];
}

function yeniKutu(tanim, x, y) {
  const [w, h] = BOYUT[tanim.tip];
  if (x == null || y == null) [x, y] = bosYerBul(w, h);
  const o = {
    ...tanim, id: crypto.randomUUID(), w, h, z: ++enUst,
    x: Math.round(Math.max(0, Math.min(4000 - w, x))),
    y: Math.round(Math.max(0, Math.min(3000 - h, y))),
  };
  if (o.tip === 'pano') o.renk ??= RENKLER.pano[ogeler.filter((k) => k.tip === 'pano').length % RENKLER.pano.length];
  if (o.tip === 'not') o.renk ??= RENKLER.not[0];
  return o;
}

function onizle(o) {
  if (bekleyen) reddet(bekleyen);
  o.onizleme = true;
  bekleyen = o;
  ciz(o);
  const kutu = o.kutu;
  kutu.classList.add('onizleme');
  const onay = el('div', { class: 'onay', role: 'group', 'aria-label': 'Saklayayım mı?' },
    'Saklayayım mı?',
    el('button', { class: 'evet', onclick: () => sakla(o) }, 'Evet'),
    el('button', { class: 'hayir', onclick: () => reddet(o) }, 'Hayır'));
  kutu.append(onay);
  kutu.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  onay.querySelector('.evet').focus({ preventScroll: true });
}

function sakla(o) {
  delete o.onizleme;
  bekleyen = null;
  o.kutu.classList.remove('onizleme');
  o.kutu.querySelector('.onay')?.remove();
  ogeler.push(o);
  kaydet();
  bildir(`${AD[o.tip]} tuvale sabitlendi.`);
  o.kutu.querySelector('[contenteditable]:empty')?.focus();
}

function reddet(o) {
  o.kutu?.remove();
  bekleyen = null;
}

addEventListener('keydown', (e) => {
  if (!bekleyen || e.target.closest?.('input, [contenteditable]')) return;
  if (e.key === 'Enter') { e.preventDefault(); sakla(bekleyen); }
  if (e.key === 'Escape') reddet(bekleyen);
});

// ================= Panel =================
function panelAc(ac) {
  pencere.hidden = !ac;
  nokta.setAttribute('aria-expanded', String(ac));
  if (ac) {
    if (!ipucu.hidden) { ipucu.hidden = true; localStorage.setItem(`nokta-ipucu-${kullanici}`, '1'); }
    setTimeout(() => istekGirdi.focus(), 50);
  } else {
    duzenlemeyiBitir();
  }
}
nokta.addEventListener('click', () => panelAc(pencere.hidden));
addEventListener('keydown', (e) => e.key === 'Escape' && !bekleyen && panelAc(false));
addEventListener('pointerdown', (e) => {
  if (pencere.hidden || pencere.contains(e.target) || e.target === nokta || e.target.closest?.('.onay')) return;
  if (duzenlenen && duzenlenen.kutu?.contains(e.target)) return;
  panelAc(false);
});

function ornekleriGoster(liste) {
  istekForm.querySelector('.ornekler').replaceChildren(...liste.map((t) => el('button', { type: 'button' }, t)));
}
istekForm.querySelector('.ornekler').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  istekGirdi.value = b.textContent.includes('…') ? b.textContent.replace(/https:\/\/….*$/, 'https://') : b.textContent;
  istekGirdi.focus();
});

function duzenlemeyeAl(o) {
  duzenlemeyiBitir();
  duzenlenen = o;
  o.kutu?.classList.add('duzenleniyor');
  seciliKutu.hidden = false;
  seciliKutu.querySelector('b').textContent = AD[o.tip] + (o.baslik ? ` · ${o.baslik}` : o.sehir ? ` · ${o.sehir}` : '');
  istekGirdi.placeholder = `Örn. ${DUZENLE_ORNEKLERI[o.tip][0]}`;
  istekForm.querySelector('button[type="submit"]').textContent = 'Uygula';
  ornekleriGoster(DUZENLE_ORNEKLERI[o.tip]);
  if (pencere.hidden) { pencere.hidden = false; nokta.setAttribute('aria-expanded', 'true'); }
  setTimeout(() => istekGirdi.focus(), 50);
}

function duzenlemeyiBitir() {
  if (!duzenlenen) return;
  duzenlenen.kutu?.classList.remove('duzenleniyor');
  duzenlenen = null;
  seciliKutu.hidden = true;
  istekGirdi.placeholder = 'Örn. Final sınavıma 15 ocak geri sayım';
  istekForm.querySelector('button[type="submit"]').textContent = 'Ekle';
  ornekleriGoster(OLUSTUR_ORNEKLERI);
}
seciliKutu.querySelector('button').addEventListener('click', duzenlemeyiBitir);

istekForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const metin = istekGirdi.value.trim();
  if (!metin) return;

  if (duzenlenen) {
    const o = duzenlenen;
    const sonuc = niyetleDuzenle(o, metin);
    if (!sonuc) {
      bildir(`Bu ${AD[o.tip].toLocaleLowerCase('tr-TR')} için anlayamadım. Örn. "${DUZENLE_ORNEKLERI[o.tip][0]}"`, { hata: true, sure: 5000 });
      return;
    }
    istekGirdi.value = '';
    if (sonuc.sil) { sil(o); bildir(`${AD[o.tip]} silindi.`); return; }
    if (o.tip === 'gorsel' || o.tip === 'baglanti') {
      if (sonuc.degisiklik.url && !guvenliUrl(sonuc.degisiklik.url)) { bildir('Geçerli bir http(s) adresi gir.', { hata: true }); return; }
    }
    Object.assign(o, sonuc.degisiklik);
    yenidenCiz(o);
    kaydet();
    bildir(`${AD[o.tip]} güncellendi.`);
    return;
  }

  const tanim = niyettenKutu(metin);
  if (!tanim) {
    bildir('Bunu anlayamadım. Şunları deneyebilirsin: geri sayım, yapılacaklar, hava durumu, saat, not, pano, bağlantı.', { hata: true, sure: 6000 });
    return;
  }
  if (tanim.hata) { bildir(tanim.hata, { hata: true, sure: 5000 }); return; }
  istekGirdi.value = '';
  onizle(yeniKutu(tanim));
});

// ---------- Parçaları sürükle-bırak (onay yine sorulur) ----------
function varsayilanTanim(tip) {
  const simdi = new Date();
  switch (tip) {
    case 'liste': return { tip, baslik: '', maddeler: [{ m: '', ok: false }] };
    case 'geri_sayim': return { tip, baslik: 'Geri sayım', hedef: yerelIso(new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + 7, 9)), baslangic: yerelIso(simdi), cubuk: true };
    case 'saat': return { tip, sehir: 'Yerel saat', tz: null };
    case 'hava': return { tip, sehir: 'İstanbul' };
    case 'baglanti': {
      const url = urlSor('Bağlantı adresi:');
      if (!url) return null;
      return { tip, url, etiket: prompt('Görünecek yazı:', new URL(url).hostname) || '' };
    }
    case 'gorsel': {
      const url = urlSor('Görselin adresi (https://...):');
      return url ? { tip, url } : null;
    }
    default: return { tip };
  }
}

pencere.querySelectorAll('.parca').forEach((parca) => {
  parca.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const tip = parca.dataset.tip;
    const [w, h] = BOYUT[tip];
    const sx = e.clientX, sy = e.clientY;
    let hayalet = null;
    parca.setPointerCapture(e.pointerId);

    const hareket = (e) => {
      if (!hayalet && Math.hypot(e.clientX - sx, e.clientY - sy) < 6) return;
      if (!hayalet) {
        hayalet = el('div', { class: 'hayalet' }, AD[tip]);
        hayalet.style.width = w + 'px'; hayalet.style.height = h + 'px';
        document.body.append(hayalet);
      }
      hayalet.style.left = e.clientX - 20 + 'px';
      hayalet.style.top = e.clientY - 13 + 'px';
      hayalet.style.opacity = pencere.contains(document.elementFromPoint(e.clientX, e.clientY)) ? '.35' : '1';
    };
    const birak = (e) => {
      parca.removeEventListener('pointermove', hareket);
      parca.removeEventListener('pointerup', birak);
      parca.removeEventListener('pointercancel', birak);
      let x, y;
      if (hayalet) {
        hayalet.remove();
        if (e.type !== 'pointerup' || pencere.contains(document.elementFromPoint(e.clientX, e.clientY))) return;
        x = scrollX + e.clientX - 20; y = scrollY + e.clientY - 13;
      } else if (e.type !== 'pointerup') return;
      const tanim = varsayilanTanim(tip);
      if (tanim) onizle(yeniKutu(tanim, x, y));
    };
    parca.addEventListener('pointermove', hareket);
    parca.addEventListener('pointerup', birak);
    parca.addEventListener('pointercancel', birak);
  });
});

// ---------- Zemin ----------
const renklerKutusu = $('.renkler');
renklerKutusu.append(...ZEMIN_RENKLERI.map((r) => el('button', { class: 'zrenk', 'data-renk': r, style: `background:${r}`, 'aria-label': `Zemin rengi ${r}` })));

function zeminUygula() {
  if (!['noktali', 'kareli', 'cizgili', 'duz'].includes(zemin.desen)) zemin.desen = 'noktali';
  if (!ZEMIN_RENKLERI.includes(zemin.renk)) zemin.renk = ZEMIN_RENKLERI[0];
  document.documentElement.dataset.desen = zemin.desen;
  document.documentElement.style.setProperty('--zemin', zemin.renk);
  pencere.querySelectorAll('.desen').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.desen === zemin.desen)));
  pencere.querySelectorAll('.zrenk').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.renk === zemin.renk)));
}
pencere.querySelector('.desenler').addEventListener('click', (e) => {
  const b = e.target.closest('.desen'); if (!b) return;
  zemin.desen = b.dataset.desen; zeminUygula(); kaydet();
});
renklerKutusu.addEventListener('click', (e) => {
  const b = e.target.closest('.zrenk'); if (!b) return;
  zemin.renk = b.dataset.renk; zeminUygula(); kaydet();
});

// ================= Giriş =================
const giris = $('.giris');
const girisForm = giris.querySelector('form');
let kayitModu = false;

girisForm.querySelector('[data-degistir]').addEventListener('click', () => {
  kayitModu = !kayitModu;
  girisForm.querySelector('.birincil').textContent = kayitModu ? 'Hesap oluştur' : 'Giriş yap';
  girisForm.querySelector('[data-degistir]').textContent = kayitModu ? 'Hesabın var mı? Giriş yap' : 'Hesabın yok mu? Kayıt ol';
  girisForm.elements.sifre.autocomplete = kayitModu ? 'new-password' : 'current-password';
  girisForm.querySelector('.hata').textContent = '';
});

girisForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const hata = girisForm.querySelector('.hata');
  const dugme = girisForm.querySelector('.birincil');
  hata.textContent = '';
  dugme.disabled = true;
  try {
    const res = await istek('/api/oturum', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ islem: kayitModu ? 'kayit' : 'giris', kullanici: girisForm.elements.kullanici.value, sifre: girisForm.elements.sifre.value }),
    });
    const veri = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(veri.hata || 'Giriş yapılamadı.');
    girisForm.reset();
    await baslat(veri.kullanici);
  } catch (err) {
    hata.textContent = err.name === 'TimeoutError' ? 'Sunucu yanıt vermedi, tekrar dene.' : err.message === 'Failed to fetch' ? 'Sunucuya ulaşılamadı.' : err.message;
  } finally {
    dugme.disabled = false;
  }
});

$('.cikis').addEventListener('click', async () => {
  if (yerel) return;
  await istek('/api/oturum', { method: 'DELETE' }).catch(() => {});
  location.reload();
});

// ================= Açılış =================
function tuvaliKur(veri) {
  const gecerli = (o) => BOYUT[o?.tip] && Number.isFinite(o.x) && Number.isFinite(o.y) &&
    (!['baglanti', 'gorsel'].includes(o.tip) || guvenliUrl(o.url));
  ogeler = (Array.isArray(veri?.ogeler) ? veri.ogeler : []).filter(gecerli);
  if (veri?.zemin) zemin = { ...zemin, ...veri.zemin };
  zeminUygula();
  enUst = Math.max(10, ...ogeler.map((o) => o.z || 0));
  ogeler.forEach(ciz);
  yuklendi = true;
}

async function baslat(ad) {
  kullanici = ad;
  giris.hidden = true;
  $('.uygulama').hidden = false;
  $('.hesap .ad').textContent = ad;
  ipucu.hidden = !!localStorage.getItem(`nokta-ipucu-${ad}`);
  if (yerel) {
    $('.cikis').hidden = true;
    durum.textContent = 'Önizleme: bu cihazda';
    try { tuvaliKur(JSON.parse(localStorage.getItem('nokta-yerel') || '{}')); } catch { tuvaliKur({}); }
    return;
  }
  try {
    const res = await istek('/api/tuval', { cache: 'no-store' });
    if (res.status === 401) return oturumBitti();
    if (!res.ok) throw new Error();
    tuvaliKur(await res.json());
  } catch {
    zeminUygula();
    bildir('Tuvalin yüklenemedi. Sayfayı yenileyip tekrar dene; bu arada yaptıkların kaydedilmez.', { hata: true, sure: 10000 });
    nokta.classList.add('hata');
  }
}

(async () => {
  zeminUygula();
  try {
    const res = await istek('/api/oturum', { cache: 'no-store' }, 8000);
    const tur = res.headers.get('content-type') || '';
    if (!tur.includes('json')) throw new Error('sunucu yok');
    if (res.ok) return baslat((await res.json()).kullanici);
    giris.hidden = false;
    girisForm.elements.kullanici.focus();
  } catch {
    // Dosyadan ya da yerel bir sunucudan açıldıysa: giriş olmadan, bu cihazda çalış.
    if (location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname)) {
      yerel = true;
      return baslat('yerel');
    }
    giris.hidden = false;
    girisForm.querySelector('.hata').textContent = 'Sunucuya ulaşılamadı. Biraz sonra sayfayı yenile.';
  }
})();
