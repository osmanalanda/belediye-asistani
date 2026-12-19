# Plan: Belediye Asistanı

## Seçilen "deprem" ürün
YC Requests for Startups (Winter 2027) → **"AI for City Hall"**: permits, inspections,
311 and public-records workflows for cities. (Kaynak: https://ycombinator.com/rfs)
HN 2026 temaları: agent'lar, "pahalı kapalı sistemi ucuz yazılımla değiştir" (bowling ESP32 Show HN).

## Klon (temel, ~85p)
- Vatandaş serbest metinle sorun yazar → birim + kategori + aciliyet otomatik belirlenir
- Dilekçe taslağı üretilir, takip numarası verilir
- Belediye personeli için görev panosu (Yeni / İnceleniyor / Çözüldü)

## Yerelleştirme + yenilik (100+p)
- Türkçe doğal dil sınıflandırma (Türkçe karakter/ek toleranslı), 311 yerine 153/CİMER mantığı
- **Deprem modu:** hasar bildirimi, öncelik skoru (kırmızı/turuncu/sarı/yeşil), AKOM yönlendirmesi
- Benzer bildirimleri kümeleme (aynı mahalle + kategori) → personel tekrar işi görmez
- Başvuru rehberi: sık işlemler için belge listesi
- Hesap yok, backend yok, anahtarsız çalışır (localStorage)

## Dürüstlük kuralları
- Veriler demo; gerçek belediyeyle bağlantı yok; uygulamada açıkça yazılı
- Gerçek acil durumda 112/AFAD uyarısı her zaman görünür
- Sınıflandırıcı kural tabanlı; "yapay zekâ" yerine "akıllı sınıflandırma" de denebilir, README'de sınırı yazılı

## Yapı
docs/index.html (ürün sunumu), docs/app.html (uygulama), docs/js/{classifier,store,app}.js, docs/css/style.css

## Done
Sunum + uygulama canlı (GitHub Pages), README, test edildi.
