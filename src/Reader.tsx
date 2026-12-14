import { translate } from './i18n';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Maximize,
  Bookmark,
  Settings2,
  Focus,
  Grid2X2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useApp, Pick, Img, Modal } from './ui';
import { modes, fits, type Mark } from './shared';
import type { Book } from './state';
export function MarkForm({
  chapterId,
  page,
  close,
}: {
  chapterId: number;
  page: number;
  close: () => void;
}) {
  const tr = translate(useApp().p.lang);

  const { marks, mark } = useApp(),
    old = marks.find((m) => m.chapterId === chapterId && m.page === page);
  const [form, set] = useState<Mark>(old || { chapterId, page, title: 'Sayfa ' + page, note: '' });
  return (
    <Modal title={tr('Yer imi')} close={close}>
      <input
        aria-label={tr('Yer imi adı')}
        maxLength={140}
        value={form.title}
        onChange={(e) => set({ ...form, title: e.target.value })}
      />
      <textarea
        maxLength={500}
        placeholder={tr('Kısa not')}
        value={form.note}
        onChange={(e) => set({ ...form, note: e.target.value })}
      />
      <button
        disabled={!form.title.trim()}
        className="primary"
        onClick={() => {
          mark(form);
          close();
        }}
      >
        {tr('Kaydet')}
      </button>
      {old && (
        <button
          onClick={() => {
            if (confirm('Yer imi silinsin mi?')) {
              mark(form, true);
              close();
            }
          }}
        >
          {tr('Sil')}
        </button>
      )}
    </Modal>
  );
}
export function ReadingOptions() {
  const tr = translate(useApp().p.lang);

  const { p, pref } = useApp();
  return (
    <>
      <label>
        {tr('Okuma modu')}
        <Pick label={tr('Okuma modu')} items={modes} value={p.mode} on={(mode) => pref({ mode })} />
      </label>
      <label>
        {tr('Sığdır')}
        <Pick label={tr('Sığdır')} items={fits} value={p.fit} on={(fit) => pref({ fit })} />
      </label>
      {(['rtl', 'flip', 'full'] as const).map((key, i) => (
        <label key={key}>
          <input type="checkbox" checked={p[key]} onChange={() => pref({ [key]: !p[key] })} />{' '}
          {tr(['Sağdan sola', 'Sayfa animasyonu', 'Otomatik tam ekran'][i])}
        </label>
      ))}
      <label>
        {tr('Parlaklık · %')}
        {p.light}
        <input
          type="range"
          min="30"
          max="150"
          value={p.light}
          onChange={(e) => pref({ light: +e.target.value })}
        />
      </label>
      <label>
        {tr('Arka plan')}{' '}
        <input type="color" value={p.paper} onChange={(e) => pref({ paper: e.target.value })} />
      </label>
    </>
  );
}
export default function Reader({
  book,
  c,
  start,
}: {
  book: Book;
  c: Book['chapters'][number];
  start: number;
}) {
  const tr = translate(useApp().p.lang);

  const { p, pref, progress, save, marks, read, go, toast } = useApp();
  const pages = c.chapterPage,
    n = pages.length,
    ci = book.chapters.indexOf(c),
    initial = useRef(progress.find((x) => x.chapterId === c.id)).current;
  const [page, set] = useState(Math.max(1, Math.min(n, Math.floor(start) || initial?.page || 1))),
    [zoom, scale] = useState(100),
    [visible, show] = useState(true),
    [menu, open] = useState(''),
    [focus, lock] = useState(false),
    [drag, pull] = useState(0),
    [turn, animate] = useState(0),
    [scroll, setScroll] = useState(0);
  const view = useRef<HTMLDivElement>(null),
    startX = useRef<number | null>(null),
    busy = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout>>(undefined),
    turnTimer = useRef<ReturnType<typeof setTimeout>>(undefined),
    restored = useRef(false);
  const web = p.mode === modes[3],
    double = p.mode === modes[2],
    flip =
      p.mode === modes[0] &&
      p.flip &&
      p.motion &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches,
    dir = p.rtl ? -1 : 1;
  // Page 1 is the cover. Interior spreads always begin on even pages.
  const first = double && page > 1 ? page - (page % 2) : page,
    spread = double && first > 1 && first < n ? [first, first + 1] : [first],
    marked = (x: number) => marks.some((m) => m.page === x && m.chapterId === c.id);
  function wake() {
    show(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => show(false), 3700);
  }
  useEffect(() => {
    wake();
    return () => {
      clearTimeout(timer.current);
      clearTimeout(turnTimer.current);
    };
  }, []);
  function jump(x: number) {
    if (!Number.isInteger(x) || x < 1 || x > n || busy.current) return;
    set(x);
    if (web) {
      const el = view.current?.children[x - 1] as HTMLElement;
      if (el) view.current!.scrollTop = el.offsetTop;
    } else view.current?.scrollTo(0, 0);
  }
  function nextChapter(offset: number) {
    const next = book.chapters[ci + offset];
    if (next) read(book, next.id, offset === 1 ? 1 : next.chapterPage.length);
    else toast(offset === 1 ? 'Son bölümdesin' : 'İlk bölümdesin');
  }
  function step(d: number) {
    if (busy.current) return;
    const target = d > 0 ? spread.at(-1)! + 1 : first - 1;
    if (target < 1 || target > n) {
      pull(0);
      nextChapter(d);
      return;
    }
    if (!flip) {
      jump(target);
      pull(0);
      return;
    }
    busy.current = true;
    animate(d);
    turnTimer.current = setTimeout(() => {
      busy.current = false;
      animate(0);
      pull(0);
      jump(target);
    }, 415);
  }
  useLayoutEffect(() => {
    if (!web) {
      view.current?.scrollTo(0, 0);
      setScroll(0);
      return;
    }
    const v = view.current!;
    function restore() {
      const current = v.children[page - 1] as HTMLElement;
      v.scrollTop = (!restored.current && !start && initial?.scroll) || current?.offsetTop || 0;
      setScroll(v.scrollTop);
    }
    restore();
    const imgs = Array.from(v.querySelectorAll('img'));
    const ready = Promise.all(imgs.slice(0, page).map((img) => img.decode().catch(() => null)));
    let active = true;
    ready.then(() => {
      if (active) {
        restore();
        restored.current = true;
      }
    });
    return () => {
      active = false;
    };
  }, [web]);
  useEffect(() => {
    const last = spread.at(-1)!;
    function record() {
      save(
        {
          mangaId: book.id,
          chapterId: c.id,
          page: double ? last : page,
          total: n,
          percent: (last * 100) / n,
          scroll: web ? view.current?.scrollTop || 0 : 0,
          updated: new Date().toISOString(),
        },
        spread,
      );
    }
    if (!web) {
      record();
      return;
    }
    const id = setTimeout(record, 130);
    window.addEventListener('pagehide', record);
    return () => {
      clearTimeout(id);
      window.removeEventListener('pagehide', record);
    };
  }, [page, p.mode, scroll]);
  useEffect(() => {
    for (const x of pages.slice(page, page + 2)) {
      const img = new Image();
      img.src = x.src;
    }
  }, [page, pages]);
  async function full() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      toast('Tam ekran desteklenmiyor');
    }
  }
  function size(d: number) {
    scale((x) => Math.max(50, Math.min(300, x + d)));
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        open('');
        lock(false);
        wake();
        return;
      }
      if (
        document.querySelector('dialog[open]') ||
        menu ||
        e.ctrlKey ||
        e.metaKey ||
        /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)
      )
        return;
      const actions: Record<string, () => void> = {
        arrowright: () => step(dir),
        arrowleft: () => step(-dir),
        ' ': () => step(1),
        f: full,
        b: () => open('mark'),
        m: () => pref({ mode: modes[(modes.indexOf(p.mode) + 1) % 4] }),
        '+': () => size(10),
        '=': () => size(10),
        '-': () => size(-10),
        home: () => jump(1),
        end: () => jump(n),
      };
      const action = actions[e.key.toLowerCase()];
      if (action) {
        e.preventDefault();
        wake();
        action();
      }
    }
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  });
  const amount = turn || drag,
    sign = Math.sign(amount) * dir,
    target = page + Math.sign(amount);
  function sheet(x: number) {
    return <Img lazy={false} className="paper" src={pages[x - 1].src} alt={'Sayfa ' + x} />;
  }
  return (
    <div
      className={'reader ' + ((visible && !focus) || menu ? '' : 'hiddenBars')}
      style={{ background: p.paper }}
      onPointerMove={() => {
        if (!focus) wake();
      }}
    >
      <div className="rTop bar row" onMouseMove={wake}>
        <button
          title={tr('Seriye dön')}
          onClick={() => {
            if (web)
              save(
                {
                  chapterId: c.id,
                  mangaId: book.id,
                  page,
                  total: n,
                  percent: (page * 100) / n,
                  scroll: view.current?.scrollTop || 0,
                  updated: new Date().toISOString(),
                },
                [page],
              );
            if (document.fullscreenElement) document.exitFullscreen();
            go('/manga/' + book.id);
          }}
        >
          <ArrowLeft />
          <span>{book.title}</span>
        </button>
        <select aria-label={tr('Bölüm')} value={c.id} onChange={(e) => read(book, +e.target.value)}>
          {book.chapters.map((ch) => (
            <option key={ch.id} value={ch.id}>
              {ch.number}. {ch.title}
            </option>
          ))}
        </select>
        <button className="push icon" title={tr('Yer imi (B)')} onClick={() => open('mark')}>
          <Bookmark fill={marked(page) ? 'currentColor' : 'none'} />
        </button>
        <button title={tr('Odaklan')} className="icon" onClick={() => lock(true)}>
          <Focus />
        </button>
        <button title={tr('Tam ekran')} className="icon" onClick={full}>
          <Maximize />
        </button>
        <button title={tr('Okuyucu ayarları')} className="icon" onClick={() => open('settings')}>
          <Settings2 />
        </button>
      </div>
      <div
        className={'viewport ' + (web ? 'web' : '')}
        ref={view}
        style={{ filter: 'brightness(' + p.light + '%)' }}
        onScroll={(e) => {
          if (!web) return;
          const v = e.currentTarget,
            mid = v.scrollTop + v.clientHeight * 0.48;
          let x = 1;
          for (const el of Array.from(v.children) as HTMLElement[])
            if (el.offsetTop <= mid) x = Array.from(v.children).indexOf(el) + 1;
          set(x);
          setScroll(v.scrollTop);
        }}
        onClick={(e) => {
          if (web || e.target === e.currentTarget) {
            lock(false);
            wake();
          }
        }}
      >
        {web ? (
          pages.map((x, i) => (
            <div className="webpage" style={{ width: zoom + '%', maxWidth: 8 * zoom }} key={x.id}>
              <Img src={x.src} lazy={i > page} alt={'Sayfa ' + (i + 1)} />
              {marked(i + 1) && <Bookmark />}
            </div>
          ))
        ) : (
          <div
            className={'spread fit' + fits.indexOf(p.fit)}
            style={{
              zoom: zoom / 100,
              flexDirection: p.rtl ? 'row-reverse' : 'row',
              touchAction: zoom > 100 ? 'auto' : 'pan-y pinch-zoom',
            }}
            onPointerDown={(e) => {
              if (!busy.current && e.button === 0) {
                startX.current = e.clientX;
                e.currentTarget.setPointerCapture(e.pointerId);
              }
            }}
            onPointerMove={(e) => {
              if (startX.current === null || busy.current || !flip) return;
              const dx = ((startX.current - e.clientX) * dir) / e.currentTarget.offsetWidth;
              if (page + Math.sign(dx) > 0 && page + Math.sign(dx) <= n)
                pull(Math.max(-0.85, Math.min(0.85, dx)));
            }}
            onPointerCancel={() => {
              startX.current = null;
              pull(0);
            }}
            onPointerUp={(e) => {
              if (startX.current === null) return;
              const dx = startX.current - e.clientX,
                r = e.currentTarget.getBoundingClientRect(),
                x = (e.clientX - r.left) / r.width;
              startX.current = null;
              if (Math.abs(dx) > 32) step(Math.sign(dx) * dir);
              else if (x < 0.36 || x > 0.64) step((x < 0.36 ? -1 : 1) * dir);
              else {
                pull(0);
                lock(false);
                wake();
              }
            }}
          >
            {spread.map((x) => (
              <div className="leaf" key={x}>
                {amount !== 0 && target >= 1 && target <= n && (
                  <div className="under">{sheet(target)}</div>
                )}
                <div
                  className={'turn ' + (turn ? 'moving' : '')}
                  style={{
                    transformOrigin: sign > 0 ? 'left' : 'right',
                    transform: 'rotateY(' + -amount * dir * 177 + 'deg)',
                    boxShadow: '0 8px ' + Math.abs(amount) * 65 + 'px #000a',
                  }}
                >
                  <div className="front">
                    {sheet(x)}
                    <div
                      className="curl"
                      style={{
                        opacity: Math.min(1, Math.abs(amount) * 3),
                        transform: sign < 0 ? 'scaleX(-1)' : '',
                      }}
                    />
                  </div>
                  <div className="verso">{sheet(x)}</div>
                </div>
                {marked(x) && <Bookmark className="ribbon" fill="currentColor" />}
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="bar rBottom row">
        <button className="icon" title={tr('Küçük resimler')} onClick={() => open('pages')}>
          <Grid2X2 />
        </button>
        <Pick label={tr('Mod')} items={modes} value={p.mode} on={(mode) => pref({ mode })} />
        <button title={tr('Geri')} onClick={() => step(-dir)}>
          <ChevronLeft />
        </button>
        <input
          aria-label={tr('Sayfa')}
          type="range"
          min={1}
          max={n}
          value={page}
          dir={p.rtl ? 'rtl' : 'ltr'}
          onChange={(e) => jump(+e.target.value)}
        />
        <b>
          {spread.join('–')} / {n}
        </b>
        <button title={tr('İleri')} onClick={() => step(dir)}>
          <ChevronRight />
        </button>
        <button title={tr('Uzaklaştır')} className="desktop" onClick={() => size(-10)}>
          <ZoomOut />
        </button>
        <button title={tr('Sıfırla')} className="desktop" onClick={() => scale(100)}>
          %{zoom}
        </button>
        <button title={tr('Yakınlaştır')} className="desktop" onClick={() => size(10)}>
          <ZoomIn />
        </button>
      </div>
      {menu === 'settings' && (
        <Modal title={tr('Okuyucu')} close={() => open('')}>
          <ReadingOptions />
          <div className="row">
            <button onClick={() => size(-10)}>−</button>%{zoom}
            <button onClick={() => size(10)}>+</button>
          </div>
        </Modal>
      )}
      {menu === 'mark' && <MarkForm page={page} chapterId={c.id} close={() => open('')} />}
      {menu === 'pages' && (
        <Modal title={tr('Sayfalar')} close={() => open('')}>
          <div className="thumbs">
            {pages.map((x, i) => (
              <button
                key={x.id}
                onClick={() => {
                  jump(i + 1);
                  open('');
                }}
              >
                <Img src={x.src} />
                {i + 1}
                {marked(i + 1) && <Bookmark />}
              </button>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}
