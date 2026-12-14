import { db, hash } from '../src/db';
import { genres, formats, audiences, states } from '../src/shared';
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const rows = [
  [
    'Echoes of the Moon',
    '月の残響',
    'Ayın Yankıları',
    'Ay ışığının kayıp ruhları uyandırdığı bir dünyada, genç tapınak muhafızı Yuna geçmişini değiştirecek bir sırrın peşine düşer.',
    '2 0 7 13',
    'Gümüş çan|İkinci yankı',
  ],
  [
    'Crimson Horizon',
    '紅の地平線',
    'Kızıl Ufuk',
    'Ateş kuşunun küllerinde kardeşinin sesini duyan Ren, yanan kentin duvarlarını aşar.',
    '0 1 13',
    'Kül|Kıvılcım|Ateş kuşu',
  ],
  [
    'The Last Sakura',
    '最後の桜',
    'Son Sakura',
    'Bir bahar sabahı Mina, henüz yazmadığı bir mektubu okulun bahçesinde bulur.',
    '4 9 6',
    'Zarf|Yarın',
  ],
  [
    'Beyond the Astral Gate',
    '星の扉の向こう',
    'Yıldız Geçidi',
    'Göğün yırtıldığı gece Arin dev bir balinanın izinde başka bir evrene adım atar.',
    '3 10 1',
    'Eşik|Yörünge|Ninni',
  ],
  [
    'The Hollow Kingdom',
    '虚ろな王国',
    'Boş Krallık',
    'Savaştan dönen kral, tahtında kendi gölgesinin oturduğunu görür.',
    '2 14 8',
    'Taç|Varis',
  ],
  [
    'A Silent Tomorrow',
    '静かな明日',
    'Sessiz Yarın',
    'Yağmuru hiç dinmeyen bir şehirde sokak kedisi Sora’yı kayıp bir istasyona götürür.',
    '7 11 6',
    'Sağanak|Son tren',
  ],
  [
    'Chronicles of Aether',
    '空の記録',
    'Eter Günlükleri',
    'Uçan şehrin son pilotu haritadan silinen bir rotayı dener.',
    '1 3',
  ],
  [
    'Forgotten Stars',
    '忘れられた星',
    'Unutulan Yıldızlar',
    'Bir robot, sahiplerinin unuttuğu takımyıldızları yeniden çizer.',
    '3 11',
  ],
  [
    'Snowfall Memories',
    '雪の記憶',
    'Kar Anıları',
    'İki çocukluk arkadaşı ilk karda aynı sokakta karşılaşır.',
    '4 6',
  ],
  [
    'Midnight Reverie',
    '真夜中の夢',
    'Gece Düşü',
    'Maskelerin yüzlerle yer değiştirdiği bir gecede kimliğini nasıl kanıtlarsın?',
    '8 14',
  ],
  [
    'Violet Destiny',
    '紫の運命',
    'Mor Kader',
    'Sarayın terzisi geleceği elbiselerin dikişlerinde okur.',
    '2 4',
  ],
  [
    'Celestial Bloom',
    '天の花',
    'Gök Çiçeği',
    'Her dileğin bir ormana dönüştüğü dağda ilk bahçıvan uyanır.',
    '2 11',
  ],
  ['Overtime', '延長戦', 'Uzatma', 'Okulun kapanmasına üç sayı kaldı.', '12 9'],
  ['Neko Café', '猫カフェ', 'Kedi Kafe', 'Bu kafede siparişleri kediler seçer.', '5 11'],
  [
    'Salt & Scarlet',
    '赤い海',
    'Kızıl Deniz',
    'Bir kaptan kayıp pusulasını okyanusun dibinde arıyor.',
    '1 0',
  ],
  ['Neon Relay', '夜のリレー', 'Gece Yarışı', 'Son kurye veri fırtınasını geçmek zorunda.', '3 0'],
  ['Coda', '終曲', 'Son Nota', 'Nota defterindeki son sayfa her gece değişir.', '4 7'],
  [
    'Thunder Line',
    '雷線',
    'Yıldırım Hattı',
    'Elektriği depolayan bir koşucu kendi rekoruyla yarışır.',
    '12 0',
  ],
  ['Skyharbor', '空港', 'Gök Limanı', 'Bulutların ötesinde liman vergisi anılarla ödenir.', '10 1'],
  ['Room 13', '十三号室', 'Oda 13', 'Yurttaki boş odanın kapısı yalnız sınav haftası açılıyor.', '14 9'],
  ['Blue Lane', '青い道', 'Mavi Kulvar', 'Genç yüzücü, dalgalardan korkusuyla yüzleşir.', '12 6'],
  [
    'After Hours',
    '閉店後',
    'Mesai Sonrası',
    'Saatçi, çalınan dakikaları izlemek için bir dedektif tutar.',
    '7 8',
  ],
  [
    'Pocket Spell',
    '小さな魔法',
    'Cep Büyüsü',
    'Büyücünün tavşanı yanlışlıkla öğretmene dönüşür.',
    '5 2',
  ],
  [
    'Pearl Dynasty',
    '真珠の王朝',
    'İnci Hanedanı',
    'Ejderhanın sakladığı inciyi bulacak kişi veliaht olacak.',
    '2 1',
  ],
];
async function main() {
  if ((await db.user.count()) || (await db.manga.count())) return console.log('Mevcut veriler korundu.');
  const credentials: string[] = [];
  await db.$transaction(
    async (tx) => {
      const people = [];
      for (const name of [
        'admin',
        'demo',
        'Lale',
        'Atlas',
        'Kuzey',
        'Sena',
        'Aki',
        'Deniz',
        'Nehir',
        'Umut',
        'Yuki',
      ]) {
        const pass = randomBytes(12).toString('base64url'),
          email = name.toLowerCase() + '@yomira.local';
        if (people.length < 2) credentials.push(email + '   ' + pass);
        people.push(
          await tx.user.create({
            data: {
              name,
              email,
              hash: hash(pass),
              role: name === 'admin' ? 'ADMIN' : 'USER',
              avatar: '/art/c' + (people.length + 1) + '.webp',
            },
          }),
        );
      }
      for (const name of genres) await tx.genre.create({ data: { name } });
      for (const [i, [title, jp, tr, description, list, chapters]] of rows.entries()) {
        const cover = '/art/c' + i + '.webp',
          names = list.split(' ').map((n) => genres[+n]);
        const m = await tx.manga.create({
          data: {
            title,
            description,
            cover,
            banner: i ? cover : '/art/moon.webp',
            year: 2026 - (i % 7),
            status: states[i < 6 ? (i % 3 === 2 ? 1 : 0) : i % 4 === 1 ? 2 : 3],
            language: 'TR',
            format: formats[i < 6 ? [0, 1, 0, 3, 2, 0][i] : i % 5],
            audience: audiences[i % 5],
            author: ['Rei Aoki', 'Hana Kim', 'Kei Lin', 'Yun Lee'][i % 4],
            artist: ['Aya Mori', 'Ren Ito', 'Liu Wei'][i % 3],
            mangaAlternativeTitle: { create: [{ name: jp }, { name: tr }] },
            mangaGenre: { create: names.map((name) => ({ genre: { connect: { name } } })) },
            created: new Date(Date.now() - i * 86400000),
          },
        });
        for (let j = 2; j < people.length; j++)
          await tx.rating.create({
            data: {
              userId: people[j].id,
              mangaId: m.id,
              score: 10 - ((j * 7 + i * 3) % (i === 0 ? 2 : 3 + (i % 5))),
            },
          });
        if (!chapters) continue;
        for (const [k, name] of chapters.split('|').entries()) {
          const length = 6 / chapters.split('|').length + 1;
          const c = await tx.chapter.create({
            data: {
              mangaId: m.id,
              number: k + 1,
              title: name,
              published: true,
              created: new Date(Date.now() - (7 - k * (length === 3 ? 3 : 6) + i) * 86400000),
              chapterPage: {
                create: Array.from({ length }, (_, p) => ({
                  position: p + 1,
                  src: p ? '/art/p' + i + '-' + (k * (length - 1) + p - 1) + '.webp' : cover,
                })),
              },
            },
          });
          for (let j = 2; j < 2 + [9, 5, 7, 4, 5, 4][i]; j++) {
            const userId = people[j].id,
              page = 1 + ((j + i + k) % length);
            await tx.readingProgress.create({
              data: {
                userId,
                chapterId: c.id,
                mangaId: m.id,
                page,
                total: length,
                percent: (page * 100) / length,
                scroll: 0,
              },
            });
            await tx.pageVisit.createMany({
              data: Array.from({ length: page }, (_, n) => ({ userId, chapterId: c.id, page: n + 1 })),
            });
          }
        }
      }
    },
    { timeout: 60000 },
  );
  writeFileSync(process.env.YOMIRA_DEMO_FILE || 'demo-accounts.txt', credentials.join('\n'), {
    mode: 0o600,
  });
  console.log('Yerel oturum bilgileri demo-accounts.txt içinde.');
}
main().finally(() => db.$disconnect());
