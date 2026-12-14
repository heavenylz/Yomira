# Yomira · ヨミラ

**Her sayfa, yeni bir dünya.**

## Kısa sunum metni

Bir çizgi romanı yarıda bırakıp geri döndüğümüzde son okuduğumuz sayfayı bulmak isteriz. Ama bazen önceki bir sahneyi de saklamak isteriz. Yomira'da bu iki ihtiyacı ayrı çözdüm. Uygulama son konumu otomatik kaydederken, okur istediği sayfaya kendi notuyla bir yer imi bırakabiliyor.

Yomira'da manga, manhwa, manhua ve webtoon serileri arasında arama yapılabiliyor. Okur türleri filtreleyebiliyor, kişisel koleksiyonlar oluşturabiliyor ve serileri puanlayabiliyor. Öneriler, okurun tercihleri ve okuma geçmişiyle bu bilgisayarda hesaplanıyor.

Okuyucuda 3D sayfa çevirme, tek sayfa, çift sayfa ve dikey kaydırma seçenekleri var. Bu farklı görünümleri aynı bölümde göstereceğim. Son olarak yönetici hesabıyla yeni bir bölümün nasıl yüklenip yayımlandığını ve takip eden okura nasıl bildirim ulaştığını göstereceğim.

Uygulamayı Next.js ve TypeScript ile geliştirdim. Verileri Prisma üzerinden SQLite'ta tutuyorum. Yetki kontrolü sunucuda yapılıyor. Örnek çizim ve içeriklerin hazırlanmasında yapay zekâ desteği kullandım.

## Üç dakikalık canlı gösterim

Sunumdan önce sunucuyu başlat. Normal tarayıcı penceresinde demo okur, gizli pencerede yönetici hesabını aç. Aynı adresi kullan.

| Süre | Ekranda göster |
| --- | --- |
| 0.00–0.30 | Ctrl + K ile “Echos of the Moon” ara. Yazım hatasına rağmen gelen sonucu aç ve kütüphaneye ekle. |
| 0.30–1.15 | Okumaya başla. Alt köşeden sürükle. B ile “Gümüş çan” notunu ekle. M ile görünümleri değiştir. |
| 1.15–1.40 | Başka sayfaya geç, ana sayfaya dön. Devam Et ve Yer İmleri ile iki ayrı konuma dönülebildiğini göster. |
| 1.40–2.05 | Seriye puan ver, dağılımı göster. Keşfet bölümünde Fantastik ve Manga filtrelerini birlikte uygula. |
| 2.05–2.45 | Yönetim → Seriler → Echoes of the Moon → + Bölüm yolunu izle. Deneme için public/art içinden iki farklı WebP seç. Sırayı değiştir, taslak kaydet ve yayımla. |
| 2.45–3.00 | Okur penceresinde zile tıkla. Yeni bölüm bildirimini göster. |

**Teknik soru gelirse** veritabanındaki kullanıcı ve seri çifti için benzersiz puan kısıtını, oturum çerezini ve taslak görsellerine erişim kontrolünü örnek verebilirsin.

© 2026 Yomira. Developed by heavenylz.
