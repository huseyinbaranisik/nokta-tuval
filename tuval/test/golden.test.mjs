// Altın küme testi: sabit istekler → beklenen kutu tanımları. Çalıştır: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { niyettenKutu, niyetleDuzenle, KATALOG } from '../niyet.js';

const golden = JSON.parse(readFileSync(new URL('./golden.json', import.meta.url), 'utf8'));
const [t, s] = golden.simdi.split('T');
const [yil, ay, gun] = t.split('-').map(Number);
const [sa, dk] = s.split(':').map(Number);
const simdi = new Date(yil, ay - 1, gun, sa, dk);

// Her kutu tipinin zorunlu alanları (şema)
const SEMA = {
  pano: { baslik: 'string' },
  metin: { metin: 'string' },
  not: { metin: 'string' },
  liste: { baslik: 'string', maddeler: 'object' },
  baglanti: { url: 'string', etiket: 'string' },
  gorsel: { url: 'string' },
  geri_sayim: { baslik: 'string', hedef: 'string', baslangic: 'string', cubuk: 'boolean' },
  saat: { sehir: 'string' },
  hava: { sehir: 'string' },
};

function semayaUyar(k) {
  assert.ok(KATALOG.includes(k.tip), `bilinmeyen tip: ${k.tip}`);
  for (const [alan, tur] of Object.entries(SEMA[k.tip])) {
    assert.equal(typeof k[alan], tur, `${k.tip}.${alan} ${tur} olmalı`);
  }
  if (k.hedef) assert.match(k.hedef, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  if (k.url) assert.match(k.url, /^https?:\/\//);
}

for (const { istek, beklenen } of golden.olustur) {
  test(`oluştur: "${istek}"`, () => {
    const sonuc = niyettenKutu(istek, simdi);
    assert.deepEqual(sonuc, beklenen);
    if (sonuc && !sonuc.hata) semayaUyar(sonuc);
    assert.deepEqual(niyettenKutu(istek, simdi), sonuc, 'aynı istek aynı sonucu vermeli (deterministik)');
  });
}

for (const { kutu, istek, beklenen } of golden.duzenle) {
  test(`düzenle (${kutu.tip}): "${istek}"`, () => {
    assert.deepEqual(niyetleDuzenle(kutu, istek, simdi), beklenen);
  });
}

test('tip doğruluğu: en az 10 istek doğru tipe eşleniyor', () => {
  const dogru = golden.olustur.filter(({ istek, beklenen }) => beklenen?.tip && niyettenKutu(istek, simdi)?.tip === beklenen.tip);
  assert.ok(dogru.length >= 10, `${dogru.length} doğru`);
});

test('bozuk girdiler çökertmez', () => {
  for (const g of [undefined, null, 42, '', '   ', 'x'.repeat(5000), {}, []]) {
    assert.doesNotThrow(() => niyettenKutu(g, simdi));
    assert.doesNotThrow(() => niyetleDuzenle({ tip: 'not', w: 1, h: 1 }, g, simdi));
  }
});
