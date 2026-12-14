# Yomira · ヨミラ

**Her sayfa, yeni bir dünya.** · Every page, a new world.

Yomira, çizgi romanları keşfetmek, okumak ve kişisel bir arşiv oluşturmak için geliştirilen yerel bir web uygulamasıdır. Okur ve yönetici aynı SQLite veritabanıyla çalışır. Uygulama verileri, çizimler ve yazı tipleri yereldir. İlk paket kurulumunda internet gerekir. API anahtarı veya ücretli servis gerekmez.

![Yomira ana sayfası](docs/home.png)

[**Kaynak kodlarını ZIP olarak indir**](https://github.com/heavenylz/Yomira/archive/refs/heads/main.zip) · [Sunum akışı](docs/SUNUM.md)

## Okul bilgisayarına taşıma

| İhtiyaç | İzlenecek yol |
| --- | --- |
| Kaynak kodlarını açmak ve düzenlemek | GitHub'dan ZIP indir, klasöre çıkar ve aşağıdaki kurulum adımlarını izle. |
| İlk kurulumdan sonra internetsiz sunmak | Sunum bilgisayarında önceden kurulum ve üretim derlemesi yap. Sonra aynı klasörde `npm.cmd start` çalıştır. |
| Windows x64 için USB paketi üretmek | Windows x64 ve Node.js 24 ile kurulmuş bir kopyada `npm.cmd run portable` çalıştır. Üretilen `portable-output` klasörünü **tamamıyla** kopyala. Hedefte `BASLAT.cmd` aç. |

Taşınabilir paket yerel sunucu, Node.js çalıştırıcısı, uygulama ve görselleri içerir. Açılışta 3000–3020 arasından boş bir port seçer. İlk çalıştırmada `veri` klasöründe yeni veritabanı ve demo hesap fişi oluşur. Bu paketi oluşturmak için proje kökündeki kaynakları kullan. Paketleme öncesinde geliştirme sunucusunu durdur. Windows'ta çalıştırılabilir dosyalara izin veren bir klasör seç.

**Her kurulum bağımsızdır.** GitHub yalnızca kod, kurulum araçları ve demo içeriğini taşır. Kişisel kütüphanen ve yüklemelerin için sunucuyu kapat, kaynak sürümünde `prisma/yomira.db` dosyasını veya taşınabilir sürümde `veri` klasörünü aynı sürümün temiz bir kopyasına özel olarak aktar. Mevcut bir veritabanının üzerine yazma. Misafir geçmişi ve yer imleri yalnızca ilgili tarayıcıda kalır.

## Windows ile ilk açılış

1. [Node.js](https://nodejs.org/) 24 LTS ve istersen [VS Code](https://code.visualstudio.com/) kur.
2. ZIP'in tamamını yazma iznin olan kısa bir yola çıkar. Örneğin `C:\Projeler\yomira`.
3. Klasörde **Yomira.cmd** dosyasına çift tıkla. Paket kurulumu ve ilk derleme sırasında terminal açık kalsın.
4. [127.0.0.1 üzerinden Yomira'yı aç](http://127.0.0.1:3000). Durdurmak için terminalde Ctrl+C kullan.

### PowerShell ve VS Code

Alternatif olarak VS Code'da package.json bulunan klasörü aç. Terminalde sırasıyla çalıştır.

```powershell
npm.cmd ci
npm.cmd run setup
npm.cmd run dev
```

`setup` eksikse .env.example dosyasını .env olarak kopyalar, Prisma istemcisini üretir, migration'ları uygular ve boş veritabanına örnek kayıtları yazar. Yeniden çalıştırıldığında mevcut kullanıcıları ve serileri korur. Varsayılan bağlantı `file:./yomira.db` ile `prisma/yomira.db` dosyasına gider. Uygulama kapalıyken bu dosyayı yedekleyebilirsin. Kapak ve bölüm yüklemeleri de bu dosyadadır.

Sunumdan önce geliştirme sunucusunu kapatıp üretim derlemesini hazırlayabilirsin.

```powershell
npm.cmd run build
npm.cmd start
```

Her iki sunucu da varsayılan olarak yalnızca bu bilgisayarda 3000 numaralı portu dinler. Port doluysa önce eski sunucuyu kapat veya `npm.cmd run dev -- -p 3100` komutuyla aç. Misafir verileri tarayıcı adresine bağlı olduğu için aynı adres ve portla devam et.

## macOS ve Linux

Node.js 24 kurulu bir bilgisayarda proje klasöründe çalıştır.

```bash
npm ci
npm run setup
npm run build
npm start
```

İşletim sistemi değiştiğinde node_modules veya .next klasörlerini taşıma. GitHub arşivinden temiz kurulum yap.

## Demo hesapları

| Rol | E-posta | Parola |
| --- | --- | --- |
| Okur | demo@yomira.local | İlk kurulumda üretilir |
| Yönetici | admin@yomira.local | İlk kurulumda üretilir |

Klasördeki **demo-accounts.txt** dosyasını aç veya PowerShell'de `Get-Content .\demo-accounts.txt` çalıştır. Bu dosya ilk oturum için yerel teslim fişidir. Veritabanında parolaların yalnızca tuzlu scrypt özetleri bulunur. Parolalar değiştirildiğinde yerel fiş güncellenmez. Bu hesaplar sadece yerel geliştirme ve okul sunumu içindir. Parolaları değiştirip fişi kaldırabilirsin. .env, demo hesap fişi, test fişi ve veritabanlarını paylaşma.

Sağ üstteki profil menüsünden oturum aç. Yönetici olarak girdiğinde sol menüde **Yönetim** görünür. Örnek okur ve yönetici hesaplarının yanında, katalog puanlarını ve okuma hareketlerini oluşturan dokuz kurgusal okur bulunur. İlk girişte kendi ilerlemen boştur.

## Okuyucuyu dene

- **Echoes of the Moon** ile başla. Kapağın bir köşesini sürükle veya sayfanın dış üçte birlik alanına tıkla. Ortaya dokunarak kontrolleri geri getir.
- **Beyond the Astral Gate** ve **Crimson Horizon** dikey okumaya uygun uzun sayfalar içerir.
- **The Hollow Kingdom** her bölümün sonunda geniş yatay çizim içerir.
- **The Last Sakura** ve **A Silent Tomorrow** ile keşfetme, yer imleri ve favorileri dene.
- Kapak dahil toplam 50 sayfa konumu vardır. 14 bölümün açılışında ilgili seri kapağı kullanılır. 36 hikâye sayfasında 72 farklı panel yer alır. 18 diğer seri katalog tanıtımıdır. Bölüm yayımlanmadan bu serilerde okuma eylemi sunulmaz.

| Tuş | İşlev |
| --- | --- |
| Ctrl/Cmd + K | Genel arama |
| ← / → | Seçilen yöne göre önceki veya sonraki sayfa |
| Space | İleri |
| B | Yer imi ekle veya düzenle |
| M | 3D, tek, çift ve Webtoon modları arasında geç |
| F | Tam ekran |
| + / − | Yakınlaştır veya uzaklaştır |
| Home / End | İlk veya son sayfa |
| Esc | Açık pencereyi veya odak modunu kapat, tam ekrandan çık |

![Okuma ekranı](docs/reader.png)

## İşlevler

- **Keşfet** ile seri adı, çeviri adı, yazar, çizer, açıklama ve tür ara. Filtreler adres çubuğunda saklanır. Aynı grup içindeki değerlerden herhangi biri, farklı grupların her biri eşleşmelidir. Bölüm sayısı alanı alt sınırdır.
- **Kütüphanem** altı okuma durumu, üç görünüm, toplu değişiklik ve bağımsız favoriler sunar. Koleksiyon oluşturduktan sonra kendi açılır listesinden seri ekle.
- **Okumaya devam et** son konumu kullanır. Yer imleri bu konumu değiştirmeden ayrıca kaydedilir. Misafir konumları, notları ve tercihleri localStorage'da kalır. Kayıtlı kullanıcılar için bu bilgiler veritabanındadır. Hesaplar arası otomatik aktarım yoktur.
- **Puan ve incelemeler** kullanıcı ve seri başına birer kayıttır. Puan ortalaması ve dağılım doğrudan puanlardan gelir. Spoiler metni açılana kadar kapalıdır. Başka bir kullanıcı faydalı oyu verebilir veya içeriği bildirebilir.
- **Profil** açılan seri ve bölüm sayısını, ilk kez görülen farklı sayfaları, aylık dağılımı, favori türleri ve puan ortalamasını gösterir. Tamamlanan seri sayısı kütüphanedeki Tamamladım durumundan gelir. Bölüm ilerlemesi son konumun yüzdesidir. Bir sayfaya atlamak aradaki sayfaları ziyaret edilmiş saymaz.
- **Öneriler** seçilen türe 6, favori serinin türlerine 5, en az 8 puan verilenlere 4, tamamlananlara 3 ve geçmişe 2 ağırlık ekler. Tercih edilen format 5 puan kazandırır. Ortalama puanın onda biri sıralamayı destekler. Daha önce açılan, bitirilen ve bırakılan seriler hariç tutulur.
- **Popülerlik** son yedi gün içinde güncellenen hesap ve bölüm çiftlerini sayar. Toplam okunma sayısı benzersiz hesap ve bölüm çiftlerinin tümüdür. Misafir kayıtları bu istatistiklere gönderilmez.
- **Yönetim** seri düzenleme, tür ekleme ve kaldırma, kullanıcı askıya alma, rapor inceleme ve duyuru yayımlama içerir. Yeni bir seri için kapak yükle, tür seç ve alanları doldur. Bölüm eklerken çoklu dosya seç. Dosyalar isimlerindeki sayılara göre dizilir. Sürükleyerek veya oklarla değiştir. Taslak kaydet veya hemen yayımla. Taslak sayfaları normal kullanıcıya kapalıdır.
- **Bildirimler** yeni seri, takip edilen seriye bölüm eklenmesi, faydalı oyu ve duyuru olaylarından üretilir. Takip, kütüphane veya favori kaydıdır. Zil düğmesi güncel veriyi getirir.

## Teknik yapı

Next.js 16 App Router, React 19, TypeScript, Prisma 6, SQLite, Zod, Fuse.js, Tailwind CSS 4 tabanı ve özel CSS, Motion, Lucide, Sharp, Manrope ve Outfit. Tam sürümler package.json ve package-lock.json içinde sabitlenmiştir.

| Konum | İçerik |
| --- | --- |
| src/app | Next.js sayfa girişi, ortak yerleşim, hata ekranı ve stiller |
| src/app/api/state | Oturum ve veri sorguları, doğrulanan yazma işlemleri, yönetim |
| src/app/api/media | Yüklenen görsellerin yetki kontrolü ve sunumu |
| src/App.tsx, src/ui.tsx | Gezinme, tema, ortak bileşenler ve kayıt sırası |
| src/Catalog.tsx | Ana sayfa, keşif, öneriler, arama ve seri detayları |
| src/Reader.tsx | CSS perspektifi, okuma modları, işaretler ve hareketler |
| src/Personal.tsx, src/Admin.tsx | Profil, hesap, tercihler ve yönetim |
| src/db.ts, src/state.ts, src/shared.ts | Prisma, oturum özeti, veri tipleri ve seçenekler |
| prisma | İlişkisel şema, SQL migration ve kurgusal örnek veri |
| public/art, public/logo.svg | Yerel WebP görseller ve logo |
| tests | Playwright senaryoları ve bağımsız test sunucusu |
| docs | Tarayıcı görüntüleri ve sunum notu |

Oturum çerezleri HttpOnly ve SameSite=Lax olarak ayarlanır. HTTPS bağlantısında Secure kullanılır. Oturum anahtarı veritabanında SHA-256 özeti ile bulunur. Yazma isteklerinde Origin ve özel başlık, rol ve kayıt sahipliği sunucu tarafında denetlenir. Yüklemelerde dosya başına 8 MiB, 32 milyon piksel, PNG/JPEG/WebP sınırı vardır. Sharp dosyayı çözüp WebP olarak tekrar kodlar. Bir bölümde en fazla 300 sayfa kabul edilir.

## Doğrulama

```powershell
npm.cmd run check
npm.cmd run lint
npm.cmd run build
npx.cmd playwright install chromium
npm.cmd test
```

Test sunucusu 3177 portunda çalışır. Her koşuda yalnızca prisma/e2e.db test veritabanı sıfırlanır. Testler oturum, arama, filtre, kütüphane, koleksiyon, puanlama, okuma modları, sürükleme, dokunma, yer imleri, konumun korunması, bildirim, raporlama, yönetici yüklemeleri, erişim sınırları ve eksik görselleri kapsar.

## Bilinen sınırlamalar

- Yerel kullanım ve okul sunumu hedeflenmiştir. Katalog verileri istemciye toplu gelir. Büyük ölçek için sayfalama, medya temizleme, ayrı dosya depolama, dağıtık istek sınırı ve bağımsız güvenlik incelemesi gerekir. Bu sürümde sınırlar süreç belleğindedir. Boşa çıkan yüklemeler otomatik temizlenmez.
- Yönetici bir bölümü oluştururken taslak bırakabilir ve daha sonra yayımlayabilir. Yayımlanmış bölümleri yeniden taslağa alma veya kayıt sonrasında sayfa sırasını düzenleme yoktur.
- Bildirimler veriler yeniden alındığında görünür. Anlık web push ve e-posta servisi bulunmaz. E-posta doğrulama ve unutulan parola gönderimi yapılmaz.
- İngilizce seçenek temel gezinme ve arayüz metinlerini kapsar. Bazı onaylar, hata mesajları, bildirimler ve örnek hikâyeler Türkçedir.
- 3D kıvrım CSS perspektifi, ön ve arka yüz ile gölge kullanır. Tarayıcıya göre tam ekran, hareketler ve yakınlaştırma farklı davranabilir. Azaltılmış hareket seçildiğinde sayfalar doğrudan geçer.
- Otomasyon Linux üzerinde Chromium ve mobil ekran emülasyonuyla yapıldı. Gerçek Windows, Android, iOS ve Safari cihazları ayrıca doğrulanmadı.

## Görseller ve sunum

Kapaklar, ana görsel ve çizgi roman panelleri bu proje için yapay zekâ desteğiyle oluşturulmuş özgün demo çalışmalarıdır. Hikâyeler, kişiler ve sanatçı isimleri kurgusaldır. Üçüncü taraf manga sitelerinden bölüm çekilmez.

![Seri detayları](docs/detail.png)

<img src="docs/mobile.png" width="325" alt="Telefon ekranında Yomira">

[Okul sunum metni ve kısa demo akışı](docs/SUNUM.md)

© 2026 Yomira. Developed by heavenylz.
