import { generateText } from 'ai';
import { groq } from '@ai-sdk/groq';
import { guncelSayfa, sayfayiKaydet, bugunkuBuyumeSayisi, sifirla } from './_sayfa.js';

const PANEL = '<script src="/nokta-panel.js" defer></script>';
// GROQ_API_KEY varsa Groq'un ücretsiz katmanı (kart istemez); yoksa Vercel AI Gateway.
const MODEL = process.env.GROQ_API_KEY ? groq('openai/gpt-oss-120b') : 'anthropic/claude-sonnet-5.5';
const GUNLUK_SINIR = 40; // yabancılar ücretsiz krediyi bitirmesin

const INSTRUCTIONS = `Sen "Nokta" tuvalinin büyütücüsüsün. Tuval tek dosyalık bir web sayfası (index.html).
Sahibi sayfaya Türkçe bir istek yazar; sen sayfayı o isteğe göre değiştirip TAMAMINI geri verirsin.

Kurallar:
- Sadece istenen değişikliği yap. İstenmeyen bölüm, özellik ya da içerik ekleme; mevcut her şeyi koru.
- Çıktın yalnızca tam HTML belgesi olsun: <!DOCTYPE html> ile başla, </html> ile bit. Açıklama ya da kod bloğu işareti yazma.
- CSS ve JS'yi dosyanın içine yaz. Sayfa Türkçe (lang="tr") kalsın.
- Şu satır </body>'den hemen önce aynen kalmalı, silme ve değiştirme: ${PANEL}
  Bu satır sayfanın altındaki istek kutusunu yükler. Sayfaya kendi istek/sohbet kutunu ekleme.
- Altta sabit duran istek kutusu ~80px yer kaplar; içerik onun altında kalmasın (body'ye yeterli alt boşluk ver).
- Veri saklaman gerekirse (not, liste vb.) tarayıcının localStorage'ını kullan.`;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

function clean(text) {
  let html = text.trim().replace(/^```(?:html)?\s*/i, '').replace(/```\s*$/, '').trim();
  const start = html.search(/<!DOCTYPE html>|<html[\s>]/i);
  if (start > 0) html = html.slice(start);
  if (!/<\/html>\s*$/i.test(html)) return null;
  if (!html.includes(PANEL)) {
    html = /<\/body>/i.test(html) ? html.replace(/<\/body>/i, `  ${PANEL}\n</body>`) : null;
  }
  return html;
}

export async function POST(request) {
  const { istek, sifre } = await request.json().catch(() => ({}));

  // TUVAL_SIFRE ayarlanırsa şifre istenir; ayarlı değilse herkes büyütebilir.
  if (process.env.TUVAL_SIFRE && sifre !== process.env.TUVAL_SIFRE) {
    return json({ hata: 'Şifre gerekli.', sifreGerekli: true }, 401);
  }
  if (typeof istek !== 'string' || !istek.trim() || istek.length > 2000) {
    return json({ hata: 'İstek boş ya da çok uzun.' }, 400);
  }

  try {
    if (/^\/s[ıi]f[ıi]rla$/i.test(istek.trim())) {
      return json({ html: await sifirla(request) });
    }
    if ((await bugunkuBuyumeSayisi()) >= GUNLUK_SINIR) {
      return json({ hata: `Bugünlük büyüme sınırı (${GUNLUK_SINIR}) doldu, yarın devam.` }, 429);
    }

    const current = await guncelSayfa(request);
    const { text } = await generateText({
      model: MODEL,
      instructions: INSTRUCTIONS,
      prompt: `Şu anki index.html:\n\n${current}\n\nİstek: ${istek.trim()}`,
      maxOutputTokens: 16000,
    });

    const html = clean(text);
    if (!html) return json({ hata: 'Model geçerli bir sayfa üretemedi, tekrar dene.' }, 502);

    await sayfayiKaydet(html);
    return json({ html });
  } catch (err) {
    console.error(err);
    return json({ hata: 'Büyütme başarısız: ' + (err.message || 'bilinmeyen hata') }, 500);
  }
}
