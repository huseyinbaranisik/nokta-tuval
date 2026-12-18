<img src="docs/hero.png" alt="Nokta: a blank canvas that grows as you need it. Left: the title, one-line description and three pills (9 pieces, 25 tests, 0 TL per request). Right: the real canvas with six saved boxes (countdown, to-do list, weather, clock, note, link), a new board shown as a dashed preview with the 'Saklayayım mı? Evet / Hayır' bar, and the panel opened from the dot in the top right." width="100%">

<p align="center">
  <a href="#demo">Demo</a> ·
  <a href="#what-it-does">What it does</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#course-requirements">Course requirements</a> ·
  <a href="#run-it">Run it</a> ·
  <a href="#türkçe">Türkçe</a>
</p>

**Nokta** is a canvas that starts empty and grows as you need it. You write what you want ("countdown to my final on 15 January", "Istanbul weather"), a box appears as a preview, and it asks "Saklayayım mı?" (Shall I keep it?). Each account has its own canvas. The interface is in Turkish.

It is the bonus assignment (Part 2, AI-native canvas) for the YZM301 course.

**Live:** https://nokta-tuval.vercel.app · **Demo video:** https://youtu.be/ZHqw6vziDmA

**Built with:** plain HTML, CSS and JavaScript (no framework, no build step) · Vercel Functions (Node 24) · Vercel Blob · Open-Meteo · `node:test`.

## Demo

[![Demo video on YouTube](https://img.youtube.com/vi/ZHqw6vziDmA/hqdefault.jpg)](https://youtu.be/ZHqw6vziDmA)

The 1 min 23 s video shows sign-up, the empty canvas, three boxes kept, one box rejected with "Hayır", a note dragged in from the panel, moving and resizing, two boxes improved by a request, one box deleted, the background changed, and a page refresh with everything still there.

<p align="center"><img src="docs/ekranlar.png" alt="Fig. 1: two real screenshots side by side. Left: the canvas right after the first sign-in: a dotted background, the dot in the top right and the hint 'Noktaya bas', no boxes. Right: the same account after six requests: a countdown to 15 January, a to-do list with one item ticked, Istanbul weather, Tokyo time, a yellow note and a link." width="100%"></p>

<p align="center"><sub><b>Fig. 1</b> · Left: first sign-in, empty canvas. Right: six boxes later. Taken on 18 December 2026 from a local run with a new test account; the weather box shows real Open-Meteo data. Full-size images: <a href="docs/kaynak/bos.png"><code>bos.png</code></a>, <a href="docs/kaynak/dolu.png"><code>dolu.png</code></a>.</sub></p>

## What it does

<table>
  <tr><td><b>Account and own canvas</b></td><td>Sign up with a username and password. Every account reads and writes only <code>tuvaller/&lt;name&gt;.json</code>; the session lives in an HttpOnly cookie for 30 days.</td></tr>
  <tr><td><b>Box from a request</b></td><td>Type what you want in the panel. The request is matched to one of 9 registered pieces: board, text, note, list, countdown, clock, weather, link, image. Dates ("15 ocak saat 9", "3 gün sonra", "yarın"), cities and list items are read from the sentence.</td></tr>
  <tr><td><b>Saklayayım mı?</b></td><td>Every new box, from a request or dragged from the panel, first appears as a dashed preview. <b>Evet</b> pins it and saves it, <b>Hayır</b> removes it. Nothing is saved before Evet.</td></tr>
  <tr><td><b>Move and resize</b></td><td>Drag a box by its top bar, resize it from the bottom-right corner. Position and size are saved.</td></tr>
  <tr><td><b>Improve with a request</b></td><td>Press ✎ on a box and write a change: "ilerleme çubuğu ekle", "spor ekle", "Ankara yap", "pembe yap", "büyüt", "tarih 20 ocak saat 10", "sil".</td></tr>
  <tr><td><b>Background</b></td><td>Dotted, grid, lined or plain, in six light colours. Saved with the canvas.</td></tr>
  <tr><td><b>Everything in one panel</b></td><td>The dot in the top right opens the request box, the pieces, the background and the account. The "Noktaya bas" hint shows only until the first click.</td></tr>
  <tr><td><b>Safe errors</b></td><td>A request it does not understand, a failed save, a timeout, an unknown city or a broken image each show a short message; weather has a retry button. A failed save is retried, and a canvas that failed to load is never overwritten.</td></tr>
</table>

## How it works

| File / Folder | Role |
|---|---|
| [`tuval/index.html`](tuval/index.html) | Page shell and styles: sign-in card, dot, panel, boxes. |
| [`tuval/app.js`](tuval/app.js) | Drawing boxes, drag and resize, preview and confirm, panel, background, saving. |
| [`tuval/niyet.js`](tuval/niyet.js) | Request rules: sentence → box definition, and sentence → change to a box. Pure functions, shared by the browser and the tests. |
| [`tuval/api/oturum.js`](tuval/api/oturum.js) | Sign up, sign in, sign out. Passwords are hashed with scrypt. |
| [`tuval/api/tuval.js`](tuval/api/tuval.js) | Read and write the signed-in user's canvas, with a schema check. |
| [`tuval/test/`](tuval/test/) | `golden.json` (15 requests, 8 edits) and the test that checks them. |
| [`slop-dedektoru/`](slop-dedektoru/) | My earlier course project, an Expo app. Not part of the canvas. |

```
browser ──request──▶ niyet.js ──box definition──▶ preview ──Evet──▶ PUT /api/tuval ──▶ Vercel Blob
                                                     └──Hayır──▶ removed     tuvaller/<user>.json
```

### Why this way?

| Decision | Why |
|---|---|
| Rules instead of a language model | A box is always one of the 9 registered pieces, the same request always gives the same box, there is no API key to manage and a request costs nothing. |
| Preview before saving | The assignment asks for "Saklayayım mı?"; it also makes a wrong match harmless. |
| Username and password stored in Blob | No outside sign-in service or secret to configure; Blob is already where the canvas lives. |
| One JSON file per user | Isolation is a path, not a filter: the API only ever builds `tuvaller/<signed-in user>.json`. |
| No framework, no build | Three files in the browser; Vercel serves them as they are. |

<p align="center"><img src="docs/test.png" alt="Fig. 2: real output of npm test: the last nine passing checks (list, weather, note and clock edits, type accuracy, broken input) and the summary tests 25, pass 25, fail 0." width="100%"></p>

<p align="center"><sub><b>Fig. 2</b> · Real <code>npm test</code> output on 18 December 2026, Node 24: 25 tests passed. The full log is in <a href="docs/kaynak/test.txt"><code>docs/kaynak/test.txt</code></a>.</sub></p>

The 25 tests cover 15 requests to boxes (including 2 that must not create a box), 8 edits, a type-accuracy check and broken input. Beside them, the whole flow was run in a headless browser against a local server: wrong password, sign-up, empty canvas, four boxes kept, one rejected, background change, refresh, a duplicate username refused, a second account seeing an empty canvas, the first account still seeing its four boxes, and a malformed save refused with 400.

**Cost per request:** 0 TL. No language model is called; requests are matched in the browser. Hosting is on the Vercel Hobby plan and the canvas fits in the free Blob tier.

## Course requirements

| Requirement | Where |
|---|---|
| Z1 · Sign-in, each user sees only their canvas | [`api/oturum.js`](tuval/api/oturum.js), [`api/tuval.js`](tuval/api/tuval.js) |
| Z2 · Empty canvas on first sign-in | Fig. 1, left |
| Z3 · A box from the user's request | [`niyet.js`](tuval/niyet.js) → `niyettenKutu` |
| Z4 · Preview, "Saklayayım mı?" Evet / Hayır | `onizle`, `sakla`, `reddet` in [`app.js`](tuval/app.js) |
| Z5 · Pin, move, resize | Top bar drag, corner resize |
| Z6 · Improve a box with a request, delete | ✎ → `niyetleDuzenle`; × or "sil" |
| Z7 · Persistence | Vercel Blob, checked by refreshing |
| Z8 · Live | https://nokta-tuval.vercel.app |
| Z9 · Safe errors | Messages and timeouts listed under "Safe errors" |
| Tests (optional) | `golden.json` + `npm test`, Fig. 2 |

## Run it

Node 24.

```bash
git clone https://github.com/huseyinbaranisik/nokta-tuval.git && cd nokta-tuval/tuval && npm install
```

```bash
npm test
```

To try the interface without an account, serve the folder and open http://localhost:8765. With no API behind it, the page runs in local mode: no sign-in, and the canvas is kept in this browser's `localStorage`.

```bash
python -m http.server 8765
```

To deploy your own copy, import the repository in Vercel with **Root Directory** `tuval`, then create a private Blob store and connect it to the project. That adds `BLOB_READ_WRITE_TOKEN`; no other variable is needed.

> [!NOTE]
> Passwords are hashed (scrypt) and never stored as text, but there is no password reset. This is a course project; do not reuse an important password.

## Known limits

- Requests are matched by rules, not understood by a language model. A request that names none of the 9 pieces ("merhaba nasılsın") gets "Bunu anlayamadım" and a list of things to try.
- The demo video was recorded against a local server with an in-memory Blob, before a fix: in it the list title reads "Bugünkü ılacaklarım". The rules now handle Turkish letters at word edges correctly, and a test checks that case.
- One canvas per account, 4000 × 3000 px, at most 300 boxes. No sharing between accounts.
- Image boxes take a link; there is no upload.
- No password reset and no rate limit on sign-in.

## Credits

- Weather and city lookup: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0, no key).
- The assignment: YZM301, [seyyah/nokta](https://github.com/seyyah/nokta).

---

## Türkçe

**Nokta**, boş başlayıp ihtiyacın oldukça büyüyen bir tuval. Ne istediğini yazarsın ("Final sınavıma 15 ocak geri sayım", "İstanbul hava durumu"), kutu önizleme olarak gelir ve "Saklayayım mı?" diye sorar. Her hesabın kendi tuvali var. YZM301 dersinin bonus ödevi (Kısım 2, AI-native tuval).

**Canlı:** https://nokta-tuval.vercel.app · **Demo videosu:** https://youtu.be/ZHqw6vziDmA

**Teknoloji:** düz HTML, CSS ve JavaScript (çatı ve derleme yok) · Vercel Functions (Node 24) · Vercel Blob · Open-Meteo · `node:test`.

### Demo

Video 1 dk 23 sn: kayıt, boş tuval, üç kutu, bir "Hayır", panelden sürüklenen not, taşıma ve boyutlandırma, istekle iki iyileştirme, bir silme, zemin değişimi ve yenileyince her şeyin yerinde olması. Şekil 1: solda ilk girişteki boş tuval, sağda altı kutulu hali. Şekil 2: gerçek `npm test` çıktısı.

### Neler yapıyor

<table>
  <tr><td><b>Hesap ve kendi tuvalin</b></td><td>Kullanıcı adı ve şifreyle kayıt. Her hesap yalnızca <code>tuvaller/&lt;ad&gt;.json</code> dosyasını okur ve yazar; oturum 30 gün HttpOnly çerezde.</td></tr>
  <tr><td><b>İstekten kutu</b></td><td>İstek kayıtlı 9 parçadan birine eşlenir: pano, metin, not, liste, geri sayım, saat, hava, bağlantı, görsel. Tarih, şehir ve liste maddeleri cümleden okunur.</td></tr>
  <tr><td><b>Saklayayım mı?</b></td><td>Her yeni kutu önce kesik çizgili önizleme. Evet sabitler ve kaydeder, Hayır kaldırır.</td></tr>
  <tr><td><b>Taşı, boyutlandır</b></td><td>Üst çubuktan sürükle, sağ alt köşeden büyüt. Konum ve boyut kaydedilir.</td></tr>
  <tr><td><b>İstekle iyileştir</b></td><td>Kutudaki ✎ ile: "ilerleme çubuğu ekle", "spor ekle", "Ankara yap", "pembe yap", "büyüt", "sil".</td></tr>
  <tr><td><b>Zemin</b></td><td>Noktalı, kareli, çizgili ya da düz; altı açık renk.</td></tr>
  <tr><td><b>Her şey tek panelde</b></td><td>Sağ üstteki nokta istek kutusunu, parçaları, zemini ve hesabı açar. "Noktaya bas" ipucu ilk tıklamaya kadar görünür.</td></tr>
  <tr><td><b>Güvenli hata</b></td><td>Anlaşılmayan istek, kaydedilemeyen değişiklik, zaman aşımı, bulunamayan şehir ve açılmayan görsel kısa bir mesajla bildirilir. Yüklenemeyen tuvalin üzerine asla yazılmaz.</td></tr>
</table>

### Nasıl çalışıyor

İstek tarayıcıda `niyet.js` kurallarıyla bir kutu tanımına çevrilir, önizlenir, Evet'ten sonra `PUT /api/tuval` ile kullanıcının Blob dosyasına yazılır.

| Karar | Neden |
|---|---|
| Dil modeli yerine kurallar | Kutu hep kayıtlı 9 parçadan biri, aynı istek hep aynı sonucu verir, anahtar gerekmez, istek başına maliyet 0. |
| Kaydetmeden önce önizleme | Ödev "Saklayayım mı?" istiyor; yanlış eşleşme de zararsız kalıyor. |
| Kullanıcı ve şifre Blob'da | Dışarıdan giriş servisi ya da gizli anahtar gerekmiyor. |
| Kullanıcı başına bir JSON | Ayrım bir filtre değil, dosya yolu: API yalnızca giriş yapanın yolunu kurar. |

25 test: 15 istek → kutu, 8 düzenleme, tip doğruluğu ve bozuk girdi. Ayrıca tüm akış ekransız tarayıcıda yerel sunucuya karşı denendi: yanlış şifre, kayıt, boş tuval, dört kutu, bir ret, yenileme, alınmış kullanıcı adı, ikinci hesabın boş tuvali, bozuk kaydın 400 ile reddi.

**İstek başına maliyet:** 0 TL. Dil modeli çağrılmıyor.

### Ödev kriterleri

Z1 giriş ve kişiye özel tuval (`api/oturum.js`, `api/tuval.js`) · Z2 boş tuval (Şekil 1) · Z3 istekten kutu (`niyet.js`) · Z4 önizleme ve Evet/Hayır (`app.js`) · Z5 sabitle, taşı, boyutlandır · Z6 istekle iyileştir ve sil · Z7 kalıcılık (Vercel Blob) · Z8 canlı (Vercel) · Z9 güvenli hata · Test: `golden.json` + `npm test`.

### Çalıştırma

Node 24. Yukarıdaki `git clone ... && npm install`, sonra `npm test`. Arayüzü hesapsız denemek için `tuval` klasöründe `python -m http.server 8765` çalıştır ve http://localhost:8765 adresini aç: API olmadığı için giriş istemez, tuval tarayıcının `localStorage`'ında durur. Kendi kopyanı yayınlamak için repoyu Vercel'e **Root Directory** `tuval` ile ekle ve özel bir Blob deposu bağla.

> [!NOTE]
> Şifreler scrypt ile özetlenip saklanır ama şifre sıfırlama yok. Önemli bir şifreni kullanma.

### Bilinen sınırlar

- İstekler kurallarla eşleniyor, dil modeliyle anlaşılmıyor. 9 parçadan hiçbirini anmayan istek "Bunu anlayamadım" alır.
- Demo videosu yerel sunucuda ve bir düzeltmeden önce çekildi; videodaki liste başlığı "Bugünkü ılacaklarım" görünüyor. Türkçe harfli kelime sınırları artık doğru, bir test de bunu denetliyor.
- Hesap başına bir tuval, en fazla 300 kutu. Paylaşım yok. Görsel yalnızca bağlantıyla.
- Şifre sıfırlama ve giriş denemesi sınırı yok.

### Emeği geçenler

Hava durumu ve şehir arama: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0). Ödev: YZM301, [seyyah/nokta](https://github.com/seyyah/nokta).
