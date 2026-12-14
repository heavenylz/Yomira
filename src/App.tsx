'use client';
import { translate } from './i18n';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Home,
  Compass,
  LibraryBig,
  Heart,
  History,
  FolderOpen,
  Flame,
  Clock3,
  Settings,
  Search,
  Bell,
  Moon,
  Sun,
  ChevronDown,
  PanelLeft,
  Shield,
  Menu,
  UserRound,
  LogOut,
  Bookmark,
} from 'lucide-react';
import type { Data, Book } from './state';
import { Context, request, Img, Empty, Modal, type Payload } from './ui';
import { defaults, themes, type Mark, type Position, type Preferences } from './shared';
import { Catalog, Details, Finder, HomePage } from './Catalog';
import Reader from './Reader';
import Personal from './Personal';
import Admin from './Admin';
const nav = [
  ['', 'Ana Sayfa', 'Home', Home],
  ['discover', 'Keşfet', 'Discover', Compass],
  ['library', 'Kütüphanem', 'Library', LibraryBig],
  ['favorites', 'Favorilerim', 'Favorites', Heart],
  ['history', 'Okuma Geçmişi', 'History', History],
  ['collections', 'Koleksiyonlarım', 'Collections', FolderOpen],
  ['bookmarks', 'Yer İmleri', 'Bookmarks', Bookmark],
  ['popular', 'Popüler Seriler', 'Popular', Flame],
  ['new', 'Yeni Eklenenler', 'New releases', Clock3],
  ['settings', 'Ayarlar', 'Settings', Settings],
  ['admin', 'Yönetim', 'Admin', Shield],
] as const;
function local<T>(key: string, d: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? d;
  } catch {
    return d;
  }
}
export default function App() {
  const [data, setData] = useState<Data>(),
    [url, setUrl] = useState(''),
    [message, msg] = useState(''),
    [failed, fail] = useState(false),
    [small, collapse] = useState(false),
    [menu, open] = useState(''),
    [progress, setProgress] = useState<Position[]>([]),
    [marks, setMarks] = useState<Mark[]>([]),
    [p, setP] = useState(defaults);
  const tr = translate(p.lang);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined),
    queue = useRef(Promise.resolve()),
    latest = useRef(defaults);
  function toast(s: string) {
    const feedback = document.querySelector('.dialogFeedback');
    if (feedback) feedback.textContent = tr(s);
    msg(tr(s));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => msg(''), 2800);
  }
  function go(s: string) {
    open('');
    history.pushState({}, '', s);
    setUrl(s);
    window.scrollTo(0, 0);
  }
  async function load() {
    try {
      await queue.current;
      const r = await fetch('/api/state', { cache: 'no-store' });
      if (!r.ok) throw Error();
      const d: Data = await r.json();
      setData(d);
      fail(false);
      setProgress(d.account?.readingProgress ?? local('progress', []));
      setMarks(d.account?.bookmark ?? local('marks', []));
      latest.current = d.account ? d.preferences : { ...defaults, ...local('prefs', {}) };
      setP(latest.current);
    } catch {
      fail(true);
    }
  }
  useEffect(() => {
    function pop() {
      setUrl(location.pathname + location.search);
      open('');
    }
    function keys(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        open('search');
      }
      if (e.key === 'Escape') open('');
    }
    pop();
    load();
    collapse(local('sidebar', false));
    window.addEventListener('popstate', pop);
    window.addEventListener('keydown', keys);
    return () => {
      window.removeEventListener('popstate', pop);
      window.removeEventListener('keydown', keys);
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = p.lang.toLowerCase();
    document.documentElement.dataset.theme = p.theme;
    document.documentElement.style.setProperty('--a', p.accent);
    document.body.className = (p.motion ? '' : 'still ') + (p.compact ? 'compact' : '');
  }, [p]);
  if (failed)
    return (
      <div className="splash">
        <img alt="" src="/logo.svg" />
        {tr('Bağlantı kurulamadı')}
        <button onClick={load}>{tr('Yeniden dene')}</button>
      </div>
    );
  if (!data)
    return (
      <div className="splash">
        <img src="/logo.svg" alt="Yomira" />
        <h1>Yomira</h1>
        <div className="skeleton" />
      </div>
    );
  const { books, account: u } = data,
    [path, query] = url.split('?'),
    [, route, id, chapter] = path.split('/'),
    book = books.find((b) => b.id === +id),
    params = new URLSearchParams(query),
    en = p.lang === 'EN',
    t = (tr: string, eng: string) => (en ? eng : tr);
  async function act(op: string, b: Payload = {}, message = t('Kaydedildi', 'Saved')) {
    if (!u && !['login', 'register'].includes(op)) {
      sessionStorage.setItem('return', url);
      go('/login');
      toast('Önce giriş yap');
      return false;
    }
    try {
      await queue.current;
      await request(op, b);
      await load();
      toast(message);
      return true;
    } catch (e) {
      toast((e as Error).message);
      return false;
    }
  }
  // Preserve ordering when a page turn and a preference update overlap.
  function sync(op: string, b: Payload) {
    queue.current = queue.current
      .then(async () => {
        await request(op, b);
      })
      .catch(() => toast('Kaydedilemedi. Bağlantını kontrol et.'));
  }
  function pref(changes: Partial<Preferences>) {
    const next = { ...latest.current, ...changes };
    latest.current = next;
    setP(next);
    if (u) sync('prefs', next);
    else localStorage.setItem('prefs', JSON.stringify(next));
  }
  function save(pos: Position, pages: number[]) {
    setProgress((old) => {
      const next = [pos, ...old.filter((x) => x.chapterId !== pos.chapterId)];
      if (!u) localStorage.setItem('progress', JSON.stringify(next));
      return next;
    });
    if (u) sync('progress', { ...pos, pages });
  }
  function mark(m: Mark, remove = false) {
    const next = marks.filter((x) => x.page !== m.page || x.chapterId !== m.chapterId);
    if (!remove) next.unshift(m);
    setMarks(next);
    if (u) sync('mark', { ...m, remove });
    else localStorage.setItem('marks', JSON.stringify(next));
    toast(remove ? 'Yer imi silindi' : 'Yer imi kaydedildi');
  }
  function read(b: Book, c?: number, page?: number) {
    const pos = progress.find((x) => x.mangaId === b.id && b.chapters.some((y) => y.id === x.chapterId));
    if (p.full && !document.fullscreenElement)
      document.documentElement.requestFullscreen?.().catch(() => toast('Tam ekran desteklenmiyor'));
    go(
      '/reader/' +
        b.id +
        '/' +
        (c || pos?.chapterId || b.chapters[0]?.id) +
        (page ? '?page=' + page : ''),
    );
  }
  const reader = route === 'reader' && book?.chapters.find((c) => c.id === +chapter);
  const missing = (
    <Empty>
      {tr('404 • Sayfa bulunamadı')}
      <button onClick={() => go('/')}>{tr('Ana Sayfa')}</button>
    </Empty>
  );
  const links = nav.map(([slug, tr, eng, Icon], i) =>
    slug === 'admin' && u?.role !== 'ADMIN' ? null : (
      <div key={slug} className={'nav' + i}>
        {[0, 2, 7, 9].includes(i) && (
          <small>
            {i === 0
              ? t('MENÜ', 'MENU')
              : i === 2
                ? t('KİŞİSEL', 'PERSONAL')
                : i === 7
                  ? t('TRENDLER', 'TRENDING')
                  : ''}
          </small>
        )}
        <button
          title={t(tr, eng)}
          className={route === slug ? 'active' : ''}
          onClick={() => go('/' + slug)}
        >
          <Icon />
          <span>{t(tr, eng)}</span>
        </button>
      </div>
    ),
  );
  return (
    <Context.Provider value={{ data, p, pref, go, toast, act, progress, marks, save, mark, read, t }}>
      {reader && book ? (
        <Reader key={url} book={book} c={reader} start={Number(params.get('page'))} />
      ) : (
        <div className={'shell ' + (small ? 'small ' : '') + (menu === 'nav' ? 'opened' : '')}>
          <aside>
            <button className="brand" onClick={() => go('/')}>
              <img src="/logo.svg" alt="" />
              Yomira
            </button>
            <nav>{links}</nav>
            <div className="motto">
              ヨミラ<small>{t('Her sayfa, yeni bir dünya.', 'Every page, a new world.')}</small>
            </div>
          </aside>
          {menu && <div className="veil" onClick={() => open('')} />}
          <header>
            <button
              aria-label={tr('Menü')}
              className="icon desktop"
              onClick={() => {
                collapse(!small);
                localStorage.setItem('sidebar', JSON.stringify(!small));
              }}
            >
              <PanelLeft />
            </button>
            <button className="brand mobile" onClick={() => go('/')}>
              <img src="/logo.svg" alt="Yomira" />
            </button>
            <button className="search" onClick={() => open('search')}>
              <Search />
              <span>{t('Manga, yazar veya tür ara...', 'Search manga, authors or genres...')}</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button
              title={t('Tema', 'Theme')}
              className="icon push"
              onClick={() => pref({ theme: themes[(themes.indexOf(p.theme) + 1) % 3] })}
            >
              {p.theme === themes[1] ? <Sun /> : <Moon />}
            </button>
            <button
              title={t('Bildirimler', 'Notifications')}
              className="icon bell"
              onClick={async () => {
                await load();
                go('/notifications');
              }}
            >
              <Bell />
              {u?.notification.some((n) => !n.seen) && <i />}
            </button>
            <button
              aria-label={tr('Profil menüsü')}
              className="profile"
              onClick={() => open(menu ? '' : 'user')}
            >
              <Img src={u?.avatar || '/art/c3.webp'} alt="Profil" />
              <span>{u?.name || t('Misafir', 'Guest')}</span>
              <ChevronDown size={16} />
            </button>
            {menu === 'user' && (
              <div className="dropdown stack">
                <button
                  onClick={async () => {
                    await load();
                    go(u ? '/profile' : '/login');
                  }}
                >
                  <UserRound />
                  {u ? t('Profilim', 'Profile') : t('Giriş Yap', 'Sign in')}
                </button>
                <button onClick={() => go('/settings')}>
                  <Settings />
                  {t('Ayarlar', 'Settings')}
                </button>
                {u ? (
                  <button
                    onClick={async () => {
                      if (await act('logout', {}, 'Çıkış yapıldı')) go('/');
                    }}
                  >
                    <LogOut />
                    {tr('Çıkış Yap')}
                  </button>
                ) : (
                  <button onClick={() => go('/register')}>{tr('Kayıt Ol')}</button>
                )}
              </div>
            )}
          </header>
          <main>
            <div className="fade" key={path}>
              {route === '' ? (
                <HomePage />
              ) : ['discover', 'popular', 'new', 'favorites', 'library', 'history'].includes(route) ? (
                <Catalog route={route} params={params} />
              ) : route === 'manga' && book ? (
                <Details b={book} />
              ) : route === 'admin' && u?.role === 'ADMIN' ? (
                <Admin />
              ) : [
                  'login',
                  'register',
                  'settings',
                  'profile',
                  'notifications',
                  'collections',
                  'bookmarks',
                ].includes(route) ? (
                <Personal route={route} />
              ) : (
                missing
              )}
            </div>
            <footer>© 2026 Yomira. Developed by heavenylz.</footer>
          </main>
          <div className="bottom">
            {links.slice(0, 4)}
            <button aria-label={tr('Menü')} onClick={() => open(menu ? '' : 'nav')}>
              <Menu />
            </button>
          </div>
        </div>
      )}
      {menu === 'search' && (
        <Modal title={t('Ara', 'Search')} close={() => open('')}>
          <Finder />
        </Modal>
      )}
      <AnimatePresence>
        {message && (
          <motion.div
            className="toast"
            role="status"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: p.motion ? 0.16 : 0 }}
          >
            {message}
          </motion.div>
        )}
      </AnimatePresence>
    </Context.Provider>
  );
}
