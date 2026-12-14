export const genres =
  'Aksiyon|Macera|Fantastik|Bilim Kurgu|Romantik|Komedi|Dram|Gizem|Psikolojik|Okul Hayatı|Isekai|Slice of Life|Spor|Doğaüstü|Korku'.split(
    '|',
  );
export const formats = ['Manga', 'Manhwa', 'Manhua', 'Webtoon', 'One-shot'],
  audiences = ['Shounen', 'Shoujo', 'Seinen', 'Josei', 'Kodomo'],
  states = ['Devam Ediyor', 'Tamamlandı', 'Ara Verildi', 'Yakında'],
  shelves = [
    'Şu Anda Okuyorum',
    'Okumayı Planlıyorum',
    'Tamamladım',
    'Beklemeye Aldım',
    'Okumayı Bıraktım',
    'Tekrar Okuyorum',
  ],
  modes = ['3D', 'Tek sayfa', 'Çift sayfa', 'Webtoon'],
  fits = ['Ekrana', 'Genişliğe', 'Yüksekliğe'],
  themes = ['Karanlık', 'Açık', 'AMOLED'],
  kinds = ['Yeni bölüm', 'Yeni seri', 'Etkileşim', 'Duyuru'];
export const defaults = {
  theme: themes[0],
  accent: '#a78bfa',
  compact: false,
  motion: true,
  mode: modes[0],
  fit: fits[0],
  rtl: false,
  flip: true,
  full: false,
  lang: 'TR',
  genres: [] as string[],
  muted: [] as string[],
  format: '',
  light: 100,
  paper: '#101015',
};
export type Preferences = typeof defaults;
export type Position = {
  chapterId: number;
  mangaId: number;
  page: number;
  total: number;
  percent: number;
  scroll: number;
  updated: string;
};
export type Mark = { chapterId: number; page: number; title: string; note: string };
