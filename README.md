# 🏛️ Belediye Asistanı

> Vatandaş sorunu yazar, belediye doğru ekibi saniyeler içinde bilir. Deprem sonrası hasar bildirimlerini de öncelik rengine göre sıralar.

### ▶️ [Canlı demo](https://osmanalanda.github.io/belediye-asistani/app.html) · 📑 [Ürün sunumu](https://osmanalanda.github.io/belediye-asistani/)

Bu proje bir ödev kapsamında hazırlandı: **2026 sonrası Hacker News ve YC Requests for Startups'tan bir "teknolojik deprem" ürün seçip önce klonlamak, sonra yerelleştirip yenilik katmak.**

## 1. Seçilen ürün ve gerekçe

**Y Combinator RFS (Winter 2027): "AI for City Hall"**: ruhsat, denetim, 311 ve kamu kayıtları işlerini yapay zekâyla yürüten şehir yazılımı. ([ycombinator.com/rfs](https://ycombinator.com/rfs))

Hacker News 2026 tarafında iki tema bu fikri destekliyor ([João Tomé](https://joaotome.com/data-stories/hacker-news-2026/), [chart.ly](https://chart.ly/hacker-news) özetleri):
- Yılın teması "agent"lar ve yapay zekâ.
- Pahalı, kapalı sistemi ucuz yazılımla değiştirmek: 120 bin dolarlık bowling sistemini 1.600 dolarlık ESP32'lerle değiştiren Show HN (~2.900 puan).

Elenen adaylar: "Hak Rehberi" (mevzuat hatası riski), bowling kontrol paneli (yazılım klonu zayıf kalır).

## 2. Klon (temel kapsam)

- Vatandaş sorunu serbest metinle yazar → **kategori, birim, aciliyet, tahmini süre** otomatik bulunur
- **Dilekçe taslağı** üretilir, **takip numarası** verilir
- Bildirim takip ekranı (durum geçmişi)
- Belediye personeli için **görev panosu** (Yeni / İnceleniyor / Çözüldü)

## 3. Yerelleştirme ve yenilik

| Konu | Yapılan |
|---|---|
| Türkçe | Türkçe karakter ve ek toleranslı sınıflandırma ("ÇUKUR", "cukur", "çukurlar") |
| Türkiye alışkanlığı | CİMER / ALO 153 mantığına uygun serbest metin ve dilekçe |
| 🚨 **Deprem modu** | Hasar bildirimi, öncelik skoru, Kırmızı/Turuncu/Sarı/Yeşil, AKOM yönlendirmesi |
| Tekrar kayıtlar | Aynı mahalle + kategori açık bildirimleri otomatik gruplanır |
| Acil durum | Gaz, yangın, enkaz gibi ifadeler "Acil" olur, 112 uyarısı gösterilir |
| Kurulum | Hesap ve sunucu yok, tek sayfa, `localStorage` (engelliyse bellek) |

## 4. Nasıl çalışır?

```
metin ──► classifier.js (anahtar kelime kuralları) ──► kategori + birim + aciliyet
                                                      └► dilekçe taslağı
deprem formu ──► quakePriority() ──► skor ──► renk + yönlendirme
                          ▼
                   store.js (localStorage) ──► takip ekranı + personel panosu
```

```
docs/
  index.html        ürün sunumu (problem, çözüm, karşılaştırma, iş modeli, yol haritası)
  app.html          uygulama
  js/classifier.js  sınıflandırma, deprem skoru, dilekçe
  js/store.js       kayıt saklama ve demo verisi
  js/app.js         arayüz (hash yönlendirmeli görünümler)
  css/style.css
PLAN.md             tasarım planı
```

## 5. Yerelde çalıştırma

Derleme yok, bağımlılık yok. `docs/` klasörünü herhangi bir statik sunucuyla açın:

```bash
cd docs
python -m http.server 8000
# http://localhost:8000
```

## 6. Sınırlar (dürüstlük notu)

- **Demo projedir**: hiçbir resmî kuruma bağlı değildir, gerçek vatandaş verisi içermez, örnek mahalle adları kullanır.
- Sınıflandırma **anahtar kelime kurallarına dayanır**, yapay zekâ modeli değildir. Üretimde dil modeli ve insan onayı gerekir.
- Başvuru rehberi örnek içeriktir, hukuki tavsiye değildir.
- Deprem modu **112 / AFAD'ın yerini tutmaz**; uygulamada bu uyarı her zaman görünür.

## 7. Yol haritası

1. Dil modeli (ör. Claude API) ile sınıflandırma ve özet
2. Fotoğraf ve konum ekleme, harita görünümü
3. Gerçek veritabanı ve personel girişi
4. e-Devlet / belediye sistemi entegrasyonları
5. Afet ekipleri için rota ve harita

## Geliştirme

Claude (tasarım, kod, test) ile geliştirildi. Tasarım kararları: [`PLAN.md`](PLAN.md).
