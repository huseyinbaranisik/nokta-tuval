import { generateText } from 'ai';

const REPO = 'huseyinbaranisik/nokta-tuval';
const PATH = 'tuval/index.html';
const PANEL = '<script src="/nokta-panel.js" defer></script>';
const MODEL = 'anthropic/claude-sonnet-5.5';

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

async function gh(path, init = {}) {
  const res = await fetch(`https://api.github.com/repos/${REPO}/${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28',
      ...init.headers,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.message || `GitHub ${res.status}`), { status: res.status });
  return data;
}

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
  if (!process.env.TUVAL_SIFRE || !process.env.GITHUB_TOKEN) {
    return json({ hata: 'Sunucu ayarları eksik (TUVAL_SIFRE / GITHUB_TOKEN).' }, 500);
  }

  const { istek, sifre } = await request.json().catch(() => ({}));
  if (sifre !== process.env.TUVAL_SIFRE) return json({ hata: 'Şifre yanlış.' }, 401);
  if (typeof istek !== 'string' || !istek.trim() || istek.length > 2000) {
    return json({ hata: 'İstek boş ya da çok uzun.' }, 400);
  }

  try {
    const file = await gh(`contents/${PATH}?ref=main`);
    const current = Buffer.from(file.content, 'base64').toString('utf8');

    const { text } = await generateText({
      model: MODEL,
      instructions: INSTRUCTIONS,
      prompt: `Şu anki index.html:\n\n${current}\n\nİstek: ${istek.trim()}`,
      maxOutputTokens: 32000,
    });

    const html = clean(text);
    if (!html) return json({ hata: 'Model geçerli bir sayfa üretemedi, tekrar dene.' }, 502);

    const put = await gh(`contents/${PATH}`, {
      method: 'PUT',
      body: JSON.stringify({
        message: `tuval: ${istek.trim().slice(0, 72)}`,
        content: Buffer.from(html, 'utf8').toString('base64'),
        sha: file.sha,
        branch: 'main',
      }),
    });

    return json({ html, commitUrl: put.commit.html_url });
  } catch (err) {
    if (err.status === 409) return json({ hata: 'Sayfa bu arada değişti, tekrar dene.' }, 409);
    console.error(err);
    return json({ hata: 'Büyütme başarısız: ' + (err.message || 'bilinmeyen hata') }, 500);
  }
}
