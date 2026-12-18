# Nokta

Bir noktadan başlayan fikirler. Nokta dersinden çıkıp bağımsız devam eden kişisel çalışma alanım.

| Klasör | Ne |
|---|---|
| [`tuval/`](tuval/) | Bonus ödev: boş bir tuval olarak başlayan, konuştukça benim ihtiyaçlarıma göre büyüyen web sayfası |
| [`slop-dedektoru/`](slop-dedektoru/) | Slop Dedektörü: girişim pitch'lerindeki içi boş iddiaları puanlayan Expo / React Native uygulaması (ses görselleştirici, 3D avatar, STUCK olunca uzmana WebRTC köprüsü) |

## Tuval'i aç

Canlı: **https://nokta-tuval.vercel.app**

Sayfanın altındaki kutuya isteğini yaz, **Büyüt**'e bas: yapay zeka sayfayı isteğine göre yeniden yazar. Başlangıç hali `tuval/baslangic.html`; güncel hali ve her adımın geçmişi Vercel Blob'da durur.

## Slop Dedektörü'nü çalıştır

```powershell
cd slop-dedektoru/app
```

```powershell
npm install
```

```powershell
npx expo start
```

`app/.env.example` dosyasını `app/.env` olarak kopyalayıp API anahtarlarını yaz. Anahtar yoksa mock modunda çalışır.

> [!NOTE]
> APK (60 MB) repoda değil; GitHub Releases'e eklenecek.

## Geçmiş

Bu çalışma ilk olarak [seyyah/nokta](https://github.com/seyyah/nokta) dersi kapsamında yapıldı. Buradaki kod oradaki son gönderimin (Mayıs 2026) kopyasıdır ve artık bağımsız gelişiyor.
