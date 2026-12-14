import { translate } from './i18n';
import { useState, useEffect, useRef, useMemo, type ReactNode } from 'react';
import {
  BookOpen,
  Bookmark,
  Check,
  Heart,
  Star,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Flame,
  Sparkles,
  ArrowRight,
  Share2,
  ThumbsUp,
  Flag,
  SlidersHorizontal,
  Clock3,
  Layers,
  Search,
  Trash2,
} from 'lucide-react';
import Fuse from 'fuse.js';
import { useApp, toggle, Img, Chips, Empty, Pick, Modal } from './ui';
import type { Book } from './state';
import { shelves, states, formats, audiences } from './shared';
function find(list: Book[], q: string) {
  return q.trim()
    ? new Fuse(list, {
        keys: [{ name: 'title', weight: 4 }, 'aliases', 'genres', 'author', 'artist', 'description'],
        threshold: 0.34,
        ignoreLocation: true,
      })
        .search(q.trim())
        .map((x) => x.item)
    : list;
}
function useDelay(q: string) {
  const [s, set] = useState(q);
  useEffect(() => {
    const id = setTimeout(() => set(q), 180);
    return () => clearTimeout(id);
  }, [q]);
  return s;
}
const sorts = [
  'En Popüler',
  'En Yüksek Puan',
  'En Yeni',
  'Son Güncellenen',
  'Alfabetik',
  'En Çok Okunan',
];
function sorted(list: Book[], sort = sorts[0]) {
  const date = (b: Book) => Date.parse(b.chapters.at(-1)?.created || b.created);
  return [...list].sort(
    (a, b) =>
      [
        b.week - a.week,
        b.score - a.score,
        Date.parse(b.created) - Date.parse(a.created),
        date(b) - date(a),
        a.title.localeCompare(b.title, 'tr'),
        b.views - a.views,
      ][sorts.indexOf(sort)] || 0,
  );
}
export function Finder() {
  const tr = translate(useApp().p.lang);

  const { data, go, t } = useApp(),
    [q, set] = useState(''),
    [index, select] = useState(0),
    search = useDelay(q);
  const matches = (search ? find(data.books, search) : sorted(data.books)).slice(0, 7);
  const recent: string[] = JSON.parse(localStorage.getItem('recent') || '[]');
  function visit(b: Book) {
    localStorage.setItem('recent', JSON.stringify([...new Set([q || b.title, ...recent])].slice(0, 5)));
    go('/manga/' + b.id);
  }
  return (
    <>
      <input
        autoFocus
        aria-label={tr('Ara')}
        placeholder={t('Başlık, tür, yazar…', 'Title, genre, author…')}
        value={q}
        onChange={(e) => {
          set(e.target.value);
          select(0);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && matches[index]) visit(matches[index]);
          if (e.key.startsWith('Arrow') && matches.length) {
            e.preventDefault();
            select((index + (e.key === 'ArrowUp' ? -1 : 1) + matches.length) % matches.length);
          }
        }}
      />
      {!q && recent.length > 0 && (
        <>
          <small>{tr('Son aramalar')}</small>
          <div className="row wrap">
            {recent.map((x) => (
              <button key={x} onClick={() => set(x)}>
                {x}
              </button>
            ))}
          </div>
        </>
      )}
      <small>{q ? tr('Sonuçlar') : tr('Popüler aramalar')}</small>
      {matches.map((b, i) => (
        <button key={b.id} className={index === i ? 'on result' : 'result'} onClick={() => visit(b)}>
          <Img src={b.cover} />
          {b.title}
          <small className="push">{b.author}</small>
        </button>
      ))}
      {!matches.length && <Empty>{tr('Sonuç bulunamadı')}</Empty>}
    </>
  );
}
function Score({ b }: { b: Book }) {
  return (
    <span className="score">
      <Star size={15} fill="currentColor" />
      {b.score ? b.score.toFixed(1) : '–'}
    </span>
  );
}
function Actions({ b, detail = false }: { b: Book; detail?: boolean }) {
  const { act, data, progress, read, t } = useApp(),
    added = data.account?.libraryEntry.find((e) => e.mangaId === b.id),
    pos = progress.find((x) => x.mangaId === b.id);
  return (
    <div className="row wrap actions">
      {b.chapters.length > 0 && (
        <button className="primary" onClick={() => read(b)}>
          <BookOpen />
          {pos ? t('Devam Et', 'Continue') : t('Okumaya Başla', 'Start reading')}
        </button>
      )}
      <button
        onClick={() => {
          if (!added || confirm('Kütüphaneden kaldırılsın mı?'))
            act('library', { ids: [b.id], status: shelves[1], remove: !!added });
        }}
      >
        {added ? <Check /> : <Bookmark />}
        {added ? t('Kütüphanemde', 'In library') : t('Kütüphaneme Ekle', 'Add to library')}
      </button>
      {detail && <Fav b={b} />}
    </div>
  );
}
function Fav({ b }: { b: Book }) {
  const { data, act, t } = useApp(),
    fav = data.account?.favorite.some((x) => x.mangaId === b.id);
  return (
    <button
      className={'heart icon ' + (fav ? 'liked' : '')}
      aria-label={t('Favori', 'Favorite') + ' ' + b.title}
      aria-pressed={!!fav}
      onClick={() => act('favorite', { mangaId: b.id, remove: fav })}
    >
      <Heart fill={fav ? 'currentColor' : 'none'} />
    </button>
  );
}
export function Card({
  b,
  reason,
  children,
  history = false,
}: {
  b: Book;
  reason?: string;
  children?: ReactNode;
  history?: boolean;
}) {
  const tr = translate(useApp().p.lang);

  const { go, progress, read, t } = useApp(),
    pos = progress.find((x) => x.mangaId === b.id);
  return (
    <article className="card">
      <div className="poster">
        <button className="art" onClick={() => go('/manga/' + b.id)}>
          <Img src={b.cover} alt={b.title} />
        </button>
        <Score b={b} />
        <Fav b={b} />
        <div className="peek">
          <p>{b.description}</p>
          {!!b.chapters.length && (
            <button onClick={() => read(b)}>
              <BookOpen />
              {pos ? t('Devam Et', 'Resume') : t('Oku', 'Read')}
            </button>
          )}
        </div>
        {pos && <progress max="100" value={pos.percent} />}
      </div>
      <div className="info">
        <button className="text" onClick={() => go('/manga/' + b.id)}>
          {b.title}
        </button>
        <small>
          {b.format} · {b.chapters.length ? b.chapters.length + t(' Bölüm', ' chapters') : b.status}
        </small>
        {b.chapters.length > 0 && <small className="status">{tr(b.status)}</small>}
        {reason && <small className="accent">{reason}</small>}
        {pos && history && (
          <button className="text accent" onClick={() => read(b)}>
            {tr('Bölüm')} {b.chapters.find((c) => c.id === pos.chapterId)?.number} {tr('· s.')}{' '}
            {pos.page}/{pos.total}
          </button>
        )}
        {children}
      </div>
    </article>
  );
}
function Shelf({
  title,
  icon,
  items,
  to,
  reasons,
  history = false,
}: {
  title: string;
  icon: ReactNode;
  items: Book[];
  to?: string;
  reasons?: Map<number, string>;
  history?: boolean;
}) {
  const tr = translate(useApp().p.lang);

  const { go, t } = useApp(),
    ref = useRef<HTMLDivElement>(null);
  if (!items.length) return null;
  return (
    <section>
      <div className="row sectionhead">
        {icon}
        <h2>{title}</h2>
        {to && (
          <button className="text push accent" onClick={() => go(to)}>
            {to === '/settings' ? t('Kişiselleştir', 'Customize') : t('Tümünü Gör', 'View all')}
            <ArrowRight size={16} />
          </button>
        )}
        <div className={'row arrows ' + (!to ? 'push' : '')}>
          {[-1, 1].map((n) => (
            <button
              key={n}
              className="icon"
              aria-label={n === 1 ? tr('İleri') : tr('Geri')}
              onClick={() => {
                const r = ref.current!;
                r.scrollBy({ left: n * r.clientWidth * 0.8, behavior: 'smooth' });
              }}
            >
              {n === 1 ? <ChevronRight /> : <ChevronLeft />}
            </button>
          ))}
        </div>
      </div>
      <div className="strip" ref={ref}>
        {items.map((b) => (
          <Card key={b.id} b={b} history={history} reason={reasons?.get(b.id)} />
        ))}
      </div>
    </section>
  );
}
function Hero({ items }: { items: Book[] }) {
  const tr = translate(useApp().p.lang);

  const { go, t, p } = useApp(),
    [index, set] = useState(0),
    [paused, pause] = useState(!p.motion || matchMedia('(prefers-reduced-motion: reduce)').matches),
    [hover, hold] = useState(false);
  useEffect(() => {
    if (!paused && !hover) {
      const id = setTimeout(() => set((i) => (i + 1) % items.length), 12000);
      return () => clearTimeout(id);
    }
  }, [index, paused, hover, items.length]);
  const b = items[index % items.length];
  if (!b) return null;
  return (
    <div className="hero" onMouseEnter={() => hold(true)} onMouseLeave={() => hold(false)}>
      <div key={b.id} className="heroInner fade">
        <Img className="back" lazy={false} src={b.banner} alt={b.title} />
        <div className="shade" />
        <div className="copy">
          <div className="featured">
            <Sparkles size={16} fill="currentColor" />
            {t('ÖNE ÇIKAN SERİ', 'FEATURED SERIES')}
          </div>
          <button className="text" onClick={() => go('/manga/' + b.id)}>
            <h1>{b.title}</h1>
          </button>
          <div className="original">{b.aliases[0]}</div>
          <div className="row meta">
            <Score b={b} />
            <span>•</span>
            <Layers size={16} />
            {b.chapters.length} {t('Bölüm', 'chapters')}
            <span>•</span>
            {b.format}
          </div>
          <p>{b.description}</p>
          <div className="row tags">
            {b.genres.slice(0, 3).map((g) => (
              <button onClick={() => go('/discover?genre=' + encodeURIComponent(g))} key={g}>
                {tr(g)}
              </button>
            ))}
          </div>
          <Actions b={b} />
        </div>
      </div>
      <div className="heroFoot row">
        <div className="row dots">
          {items.map((x, i) => (
            <button
              className={index === i ? 'dot selected' : 'dot'}
              aria-label={x.title}
              key={x.id}
              onClick={() => set(i)}
            >
              <Img className="previewCover" src={x.cover} alt={x.title} />
            </button>
          ))}
        </div>
        <button className="icon" aria-label={tr('Otomatik geçiş')} onClick={() => pause(!paused)}>
          {paused ? <Play size={14} /> : <Pause size={14} />}
        </button>
        <button
          className="icon push"
          aria-label={tr('Önceki seri')}
          onClick={() => set((index + items.length - 1) % items.length)}
        >
          <ChevronLeft />
        </button>
        <button
          className="icon"
          aria-label={tr('Sonraki seri')}
          onClick={() => set((index + 1) % items.length)}
        >
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
export function HomePage() {
  const tr = translate(useApp().p.lang);

  const {
    data: { books, genres, account },
    p,
    progress,
    go,
    t,
  } = useApp();
  const popular = sorted(books),
    recent = progress
      .map((x) => books.find((b) => b.id === x.mangaId))
      .filter((x, i, a): x is Book => !!x && a.indexOf(x) === i);
  // Rank locally, using only the active reader’s preferences and behavior.
  const weights = new Map<string, number>(p.genres.map((g) => [g, 6])),
    reasons = new Map<number, string>();
  const status = (b: Book) => account?.libraryEntry.find((x) => x.mangaId === b.id)?.status;
  for (const b of books) {
    const w =
      (b.mine >= 8 ? 4 : 0) +
      (recent.includes(b) ? 2 : 0) +
      (account?.favorite.some((x) => x.mangaId === b.id) ? 5 : 0) +
      (status(b) === shelves[2] ? 3 : 0);
    for (const g of b.genres) weights.set(g, (weights.get(g) || 0) + w);
  }
  function match(b: Book) {
    return (
      b.genres.reduce((a, g) => a + (weights.get(g) || 0), 0) +
      (p.format === b.format ? 5 : 0) +
      b.score / 10
    );
  }
  const picks = books
    .filter((b) => !recent.includes(b) && ![shelves[2], shelves[4]].includes(status(b) || ''))
    .sort((a, b) => match(b) - match(a));
  for (const b of picks) {
    const g = b.genres.filter((x) => weights.get(x));
    if (g.length) reasons.set(b.id, g.map(tr).join(' · ') + t(' eşleşmesi', ' match'));
    else if (b.format === p.format) reasons.set(b.id, t('Sevdiğin format', 'Preferred format'));
  }
  return (
    <>
      <Hero items={books.filter((b) => b.chapters.length).slice(0, 5)} />
      <Shelf
        title={t('Okumaya Devam Et', 'Continue reading')}
        icon={<BookOpen />}
        items={recent}
        to="/history"
        history
      />
      <Shelf
        title={t('Haftanın Popüler Mangaları', 'Popular this week')}
        icon={<Flame className="hot" fill="currentColor" />}
        items={popular.slice(0, 12)}
        to="/popular"
      />
      <Shelf
        title={t('Sana Özel Öneriler', 'Picked for you')}
        icon={<Sparkles />}
        items={picks.slice(0, 10)}
        reasons={reasons}
        to="/settings"
      />
      {[
        t('En Yüksek Puan Alanlar', 'Top rated'),
        t('Yeni Eklenen Seriler', 'New series'),
        t('Yeni Bölümler', 'New chapters'),
        t('Tamamlanmış Seriler', 'Completed'),
        t('Gözden Kaçan Mücevherler', 'Hidden gems'),
      ].map((title, i) => (
        <Shelf
          key={title}
          title={title}
          icon={i === 0 ? <Star /> : <Clock3 />}
          items={[
            sorted(books, sorts[1]),
            sorted(books, sorts[2]),
            sorted(books, sorts[3]).filter((b) => b.chapters.length),
            books.filter((b) => b.status === states[1]),
            sorted(
              books.filter((b) => b.views < 5),
              sorts[1],
            ),
          ][i].slice(0, 10)}
        />
      ))}
      <section className="stack">
        <h2>{t('Türlere Göre Keşfet', 'Browse genres')}</h2>
        <div className="row wrap">
          {genres.map((g) => (
            <button key={g.id} onClick={() => go('/discover?genre=' + encodeURIComponent(g.name))}>
              {g.name}
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
export function Catalog({ route, params }: { route: string; params: URLSearchParams }) {
  const tr = translate(useApp().p.lang);

  const {
    data: { account: u, books, genres },
    go,
    progress,
    act,
    t,
  } = useApp();
  const lib = route === 'library',
    hist = route === 'history',
    [view, display] = useState('Grid'),
    [selected, select] = useState<number[]>([]),
    [filters, show] = useState(false),
    [q, set] = useState(params.get('q') || '');
  const query = useDelay(q);
  useEffect(() => set(params.get('q') || ''), [params.get('q')]);
  function update(k: string, v: string[]) {
    params.delete(k);
    v.filter(Boolean).forEach((x) => params.append(k, x));
    go('/' + route + '?' + params);
  }
  useEffect(() => {
    if (query !== (params.get('q') || '') && q === query) update('q', [query]);
  }, [query]);
  const options: Record<string, [string, string[]]> = {
    genre: ['Tür', genres.map((g) => g.name)],
    format: ['Format', formats],
    status: ['Yayın durumu', states],
    audience: ['Demografi', audiences],
    language: ['Dil', Array.from(new Set(books.map((b) => b.language)))],
    shelf: ['Okuma durumu', shelves],
  };
  const titles: Record<string, string> = {
    library: t('Kütüphanem', 'Library'),
    favorites: t('Favorilerim', 'Favorites'),
    history: t('Okuma Geçmişi', 'History'),
    discover: t('Keşfet', 'Discover'),
    popular: t('Popüler Seriler', 'Popular series'),
    new: t('Yeni Eklenenler', 'New releases'),
  };
  const status = (b: Book) => u?.libraryEntry.find((x) => x.mangaId === b.id)?.status || '';
  const sort = params.get('sort') || (route === 'new' ? sorts[2] : sorts[0]);
  const results = useMemo(() => find(books, query), [books, query]).filter((b) => {
    if (
      (lib && !status(b)) ||
      (route === 'favorites' && !u?.favorite.some((x) => x.mangaId === b.id)) ||
      (hist && !progress.some((x) => x.mangaId === b.id))
    )
      return false;
    const attrs: Record<string, string[]> = {
      genre: b.genres,
      format: [b.format],
      status: [b.status],
      language: [b.language],
      audience: [b.audience],
      shelf: [status(b)],
    };
    return (
      Object.keys(attrs).every(
        (k) => !params.has(k) || params.getAll(k).some((x) => attrs[k].includes(x)),
      ) &&
      b.score >= Number(params.get('min')) &&
      b.score <= Number(params.get('max') || 10) &&
      (!params.has('year') || b.year === Number(params.get('year'))) &&
      b.chapters.length >= Number(params.get('count'))
    );
  });
  const list =
    hist && !params.has('sort')
      ? results.sort(
          (a, b) =>
            progress.findIndex((x) => x.mangaId === a.id) -
            progress.findIndex((x) => x.mangaId === b.id),
        )
      : query && !params.has('sort')
        ? results
        : sorted(results, sort);
  return (
    <div className="stack">
      <h1>
        {titles[route]} <small>{list.length}</small>
      </h1>
      <div className="row wrap">
        <Search />
        <input
          aria-label={tr('Katalogda ara')}
          placeholder={tr('Ara…')}
          value={q}
          onChange={(e) => set(e.target.value)}
        />
        <button onClick={() => show(!filters)}>
          <SlidersHorizontal />
          {tr('Filtreler')}
        </button>
        <Pick label={tr('Sıralama')} value={sort} items={sorts} on={(x) => update('sort', [x])} />
        {lib && (
          <Pick label={tr('Görünüm')} value={view} items={['Grid', 'Liste', 'Kompakt']} on={display} />
        )}
      </div>
      {filters && (
        <div className="panel stack">
          {Object.entries(options).map(([k, [label, items]]) => (
            <div key={k}>
              <h3>{tr(label)}</h3>
              <Chips items={items} selected={params.getAll(k)} on={(xs) => update(k, xs)} />
            </div>
          ))}
          <div className="row wrap">
            {['min', 'max', 'year', 'count'].map((k, i) => (
              <label key={k}>
                {tr(['Min. puan', 'Maks. puan', 'Yıl', 'Min. bölüm'][i])}
                <input
                  type="number"
                  min={0}
                  max={i < 2 ? 10 : 99999}
                  value={params.get(k) || ''}
                  onChange={(e) => update(k, [e.target.value])}
                />
              </label>
            ))}
          </div>
        </div>
      )}
      {params.size > 0 && (
        <div className="row wrap">
          {Array.from(params).map(([k, v]) => (
            <button
              key={k + v}
              className="on"
              onClick={() =>
                update(
                  k,
                  params.getAll(k).filter((x) => x !== v),
                )
              }
            >
              {['min', 'max', 'count'].includes(k) ? k + ' ' : ''}
              {v} ×
            </button>
          ))}
          <button
            onClick={() => {
              set('');
              go('/' + route);
            }}
          >
            {tr('Tümünü temizle')}
          </button>
        </div>
      )}
      {lib && selected.length > 0 && (
        <div className="row wrap">
          <b>
            {selected.length} {tr('seçili')}
          </b>
          <Pick
            value=""
            label={tr('Toplu durum değiştir')}
            items={['', ...shelves]}
            on={async (status) => {
              if (status && (await act('library', { ids: selected, status }))) select([]);
            }}
          />
          <button onClick={() => select([])}>{tr('Vazgeç')}</button>
        </div>
      )}
      {!list.length && (
        <Empty>
          {!u && (lib || route === 'favorites') ? (
            <button onClick={() => go('/login')}>{tr('Giriş Yap')}</button>
          ) : (
            tr('Burada henüz bir seri yok.')
          )}
          <button onClick={() => go('/discover')}>{tr('Keşfet')}</button>
        </Empty>
      )}
      <div className={'gridBooks ' + view}>
        {list.map((b) => (
          <Card b={b} key={b.id} history={hist}>
            {lib && (
              <>
                <Pick
                  items={shelves}
                  label={tr('Durum')}
                  value={status(b)}
                  on={(x) => act('library', { ids: [b.id], status: x })}
                />
                <div className="row">
                  <input
                    aria-label={tr('Seç')}
                    type="checkbox"
                    checked={selected.includes(b.id)}
                    onChange={() => select(toggle(selected, b.id))}
                  />
                  <button
                    className="icon"
                    aria-label={tr('Kaldır')}
                    onClick={() => {
                      if (confirm('Kaldırılsın mı?')) act('library', { ids: [b.id], remove: true });
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
              </>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
export function Details({ b }: { b: Book }) {
  const tr = translate(useApp().p.lang);

  const { data, act, progress, read, toast, go, t } = useApp(),
    u = data.account,
    own = b.reviews.find((x) => x.userId === u?.id);
  const [tab, set] = useState(0),
    [reverse, sort] = useState(false),
    [rating, rate] = useState(false),
    [body, write] = useState(own?.body || ''),
    [spoiler, hide] = useState(!!own?.spoiler);
  const grades = [
    'Berbat',
    'Çok Kötü',
    'Kötü',
    'Ortalama Altı',
    'Ortalama',
    'Fena Değil',
    'İyi',
    'Çok İyi',
    'Mükemmel',
    'Başyapıt',
  ];
  const chapters = (
    <div className="stack">
      <div className="row">
        <h2>
          {tr('Bölümler (')}
          {b.chapters.length})
        </h2>
        <button className="push" onClick={() => sort(!reverse)}>
          {reverse ? tr('Azalan ↓') : tr('Artan ↑')}
        </button>
      </div>
      {!b.chapters.length && <Empty>{tr('Henüz yayınlanmış bölüm yok.')}</Empty>}
      {(reverse ? [...b.chapters].reverse() : b.chapters).map((c) => {
        const pos = progress.find((x) => x.chapterId === c.id);
        return (
          <button key={c.id} className="chapter wrap" onClick={() => read(b, c.id)}>
            <BookOpen />
            {c.number}. {c.title}
            <small>
              {new Date(c.created).toLocaleDateString('tr')} · {c.chapterPage.length} {tr('sayfa')}
            </small>
            <span className="accent push">
              {pos ? (pos.percent === 100 ? 'Okundu ✓' : '%' + Math.round(pos.percent)) : tr('Oku')}
            </span>
          </button>
        );
      })}
    </div>
  );
  return (
    <div className="stack">
      <div className="detail">
        <Img src={b.banner} className="back" />
        <div className="shade" />
        <Img className="cover" src={b.cover} alt={b.title} />
        <div className="stack">
          <h1>{b.title}</h1>
          {b.aliases.join(' • ')}
          <div className="row wrap">
            <Score b={b} />({b.rating.length}) · {b.views} {tr('okuma ·')} {b.format} · {tr(b.status)}
          </div>
          <div className="row wrap tags">
            {b.genres.map((x) => (
              <button key={x} onClick={() => go('/discover?genre=' + encodeURIComponent(x))}>
                {x}
              </button>
            ))}
          </div>
          <Actions b={b} detail />
          <div className="row wrap">
            <button onClick={() => (u ? rate(true) : go('/login'))}>
              <Star />
              {b.mine ? b.mine + '/10' : tr('Puan Ver')}
            </button>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(location.href);
                  toast('Bağlantı kopyalandı');
                } catch {
                  prompt('Paylaş', location.href);
                }
              }}
            >
              <Share2 />
              {tr('Paylaş')}
            </button>
          </div>
        </div>
      </div>
      <div className="row wrap">
        {[
          t('Genel Bakış', 'Overview'),
          t('Bölümler', 'Chapters'),
          t('Değerlendirmeler', 'Reviews'),
          t('Benzer Seriler', 'Similar'),
        ].map((x, i) => (
          <button className={tab === i ? 'on' : ''} key={x} onClick={() => set(i)}>
            {x}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <div className="panel stack">
          <p>{b.description}</p>
          <small>
            {tr('Yazar ·')} {b.author}　 {tr('Çizer ·')} {b.artist}　 {tr('Yayın ·')} {b.year}　{' '}
            {b.audience} · {b.language}
          </small>
        </div>
      )}
      {tab <= 1 && chapters}
      {tab === 2 && (
        <div className="stack">
          <div className="panel stack">
            <h2>
              {tr('Puan dağılımı ·')} {b.rating.length}
            </h2>
            {grades
              .map((g, i) => {
                const n = b.rating.filter((x) => x === i + 1).length;
                return (
                  <div className="row" key={g}>
                    {i + 1}
                    <progress value={n} max={b.rating.length || 1} />
                    {n}
                  </div>
                );
              })
              .reverse()}
          </div>
          <textarea
            aria-label={tr('İncelemen')}
            placeholder={tr('İncelemeni yaz…')}
            value={body}
            onChange={(e) => write(e.target.value)}
          />
          <div className="row wrap">
            <label>
              <input type="checkbox" checked={spoiler} onChange={() => hide(!spoiler)} /> Spoiler
            </label>
            <button className="primary" onClick={() => act('review', { mangaId: b.id, body, spoiler })}>
              {own ? tr('Güncelle') : tr('Yayınla')}
            </button>
            {own && (
              <button
                onClick={async () => {
                  if (confirm('Silinsin mi?') && (await act('review', { mangaId: b.id, remove: true })))
                    write('');
                }}
              >
                {tr('Sil')}
              </button>
            )}
          </div>
          {b.reviews.map((r) => (
            <div className="panel stack" key={r.id}>
              <b>{r.user.name}</b>
              {r.spoiler ? (
                <details>
                  <summary>{tr('Spoiler • Göster')}</summary>
                  {r.body}
                </details>
              ) : (
                <p>{r.body}</p>
              )}
              {r.userId !== u?.id && (
                <div className="row">
                  <button
                    className={r.voted ? 'on' : ''}
                    onClick={() => act('vote', { id: r.id, remove: r.voted })}
                  >
                    <ThumbsUp />
                    {r.votes}
                  </button>
                  <button onClick={() => act('report', { id: r.id }, 'Bildirildi')}>
                    <Flag />
                    {tr('Bildir')}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {tab === 3 && (
        <div className="gridBooks">
          {data.books
            .filter((x) => x.id !== b.id && x.genres.some((g) => b.genres.includes(g)))
            .map((x) => (
              <Card key={x.id} b={x} />
            ))}
        </div>
      )}
      {rating && (
        <Modal title={tr('Puan Ver')} close={() => rate(false)}>
          {grades
            .map((g, i) => (
              <button
                key={g}
                className={b.mine === i + 1 ? 'on' : ''}
                onClick={async () => {
                  if (await act('rating', { mangaId: b.id, score: i + 1 })) rate(false);
                }}
              >
                {i + 1} — {tr(g)}
              </button>
            ))
            .reverse()}
          {!!b.mine && (
            <button
              onClick={async () => {
                if (
                  confirm('Puan silinsin mi?') &&
                  (await act('rating', { mangaId: b.id, remove: true }))
                )
                  rate(false);
              }}
            >
              {tr('Puanı sil')}
            </button>
          )}
        </Modal>
      )}
    </div>
  );
}
