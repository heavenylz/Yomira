import { translate } from './i18n';
import { useState } from 'react';
import { useApp, Pick, Chips, Empty, Img, Upload, Modal } from './ui';
import { themes, kinds, formats, shelves, type Mark } from './shared';
import { ReadingOptions, MarkForm } from './Reader';
import { Card } from './Catalog';
function Account() {
  const tr = translate(useApp().p.lang);

  const {
    data: { account: u },
    act,
    go,
  } = useApp();
  const [name, set] = useState(u!.name),
    [bio, write] = useState(u!.bio),
    [avatar, photo] = useState(u!.avatar),
    [banner, cover] = useState(u!.banner),
    [old, previous] = useState(''),
    [password, change] = useState('');
  return (
    <>
      <div className="panel stack">
        <h2>
          {tr('Hesap ·')} {u!.email}
        </h2>
        <label>
          {tr('Kullanıcı adı')}
          <input value={name} onChange={(e) => set(e.target.value)} />
        </label>
        <textarea placeholder={tr('Biyografi')} value={bio} onChange={(e) => write(e.target.value)} />
        <Upload label={tr('Profil fotoğrafı')} on={(a) => photo(a[0])} />
        <Upload label="Banner" on={(a) => cover(a[0])} />
        <button onClick={() => act('profile', { name, bio, avatar, banner })}>
          {tr('Profili kaydet')}
        </button>
      </div>
      <div className="panel stack">
        <h2>{tr('Güvenlik ve veriler')}</h2>
        <input
          type="password"
          placeholder={tr('Mevcut parola')}
          value={old}
          onChange={(e) => previous(e.target.value)}
        />
        <input
          type="password"
          placeholder={tr('Yeni parola (en az 8 karakter)')}
          value={password}
          onChange={(e) => change(e.target.value)}
        />
        <button
          onClick={async () => {
            if (await act('password', { old, password })) {
              change('');
              previous('');
            }
          }}
        >
          {tr('Parolayı değiştir')}
        </button>
        <button
          onClick={() => {
            const link = document.createElement('a');
            link.download = 'yomira.json';
            link.href = URL.createObjectURL(new Blob([JSON.stringify(u, null, 2)]));
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 500);
          }}
        >
          {tr('Hesap verilerini indir')}
        </button>
        {u!.role !== 'ADMIN' && (
          <button
            className="danger"
            onClick={async () => {
              if (
                confirm('Hesap ve okuma verileri kalıcı olarak silinecek. Onaylıyor musun?') &&
                (await act('erase', { old }))
              )
                go('/');
            }}
          >
            {tr('Hesabı sil')}
          </button>
        )}
      </div>
    </>
  );
}
function Collections() {
  const tr = translate(useApp().p.lang);

  const {
      data: { account, books },
      act,
    } = useApp(),
    blank = { name: '', description: '', color: '#a78bfa', icon: '✦', id: 0 };
  const [form, set] = useState(blank),
    [edit, show] = useState(false);
  return (
    <div className="stack">
      <div className="row wrap">
        <h1>{tr('Koleksiyonlarım')}</h1>
        <button
          className="primary push"
          onClick={() => {
            set(blank);
            show(true);
          }}
        >
          {tr('+ Yeni koleksiyon')}
        </button>
      </div>
      {edit && (
        <Modal title={tr('Koleksiyon')} close={() => show(false)}>
          <input
            placeholder={tr('Koleksiyon adı')}
            value={form.name}
            onChange={(e) => set({ ...form, name: e.target.value })}
          />
          <textarea
            placeholder={tr('Açıklama')}
            value={form.description}
            onChange={(e) => set({ ...form, description: e.target.value })}
          />
          <div className="row">
            <Pick
              label={tr('İkon')}
              value={form.icon}
              items={['✦', '☾', '❀', '♡', '☀', '⚡']}
              on={(icon) => set({ ...form, icon })}
            />
            <input
              aria-label={tr('Renk')}
              type="color"
              value={form.color}
              onChange={(e) => set({ ...form, color: e.target.value })}
            />
          </div>
          <button
            onClick={async () => {
              if (await act('collection', form)) show(false);
            }}
          >
            {tr('Kaydet')}
          </button>
        </Modal>
      )}
      {account!.collection.map((c) => (
        <div className="panel stack" key={c.id}>
          <div className="row wrap">
            <h2 style={{ color: c.color }}>
              {c.icon} {c.name}
            </h2>
            <button
              className="push"
              onClick={() => {
                set(c);
                show(true);
              }}
            >
              {tr('Düzenle')}
            </button>
            <button
              onClick={() => {
                if (confirm('Silinsin mi?')) act('removeCollection', { id: c.id });
              }}
            >
              {tr('Sil')}
            </button>
          </div>
          {c.description}
          <select
            aria-label={tr('Seri ekle')}
            value=""
            onChange={(e) => act('item', { id: c.id, mangaId: +e.target.value })}
          >
            <option disabled value="">
              {tr('Seri ekle')}
            </option>
            {books
              .filter((b) => !c.collectionItem.some((x) => x.mangaId === b.id))
              .map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
          </select>
          <div className="gridBooks">
            {books
              .filter((b) => c.collectionItem.some((x) => x.mangaId === b.id))
              .map((b) => (
                <Card b={b} key={b.id}>
                  <button
                    onClick={() => {
                      if (confirm('Kaldırılsın mı?'))
                        act('item', { id: c.id, mangaId: b.id, remove: true });
                    }}
                  >
                    {tr('Kaldır')}
                  </button>
                </Card>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}
export default function Personal({ route }: { route: string }) {
  const tr = translate(useApp().p.lang);

  const {
      data: { account: u, books, genres },
      act,
      p,
      pref,
      go,
      progress,
      marks,
      read,
      t,
    } = useApp(),
    register = route === 'register';
  const [mark, edit] = useState<Mark>(),
    [only, filter] = useState(false);
  if (route === 'bookmarks')
    return (
      <div className="stack">
        <h1>{tr('Yer İmleri')}</h1>
        {!marks.length && <Empty>{tr('Okurken B tuşuyla sayfaları işaretleyebilirsin.')}</Empty>}
        {marks.map((m) => {
          const b = books.find((b) => b.chapters.some((c) => c.id === m.chapterId)),
            ch = b?.chapters.find((c) => c.id === m.chapterId);
          return (
            b && (
              <div className="panel row wrap" key={m.chapterId + '-' + m.page}>
                <button onClick={() => read(b, m.chapterId, m.page)}>
                  {b.title} · {ch?.number}
                  {tr('. bölüm · s.')} {m.page}
                </button>
                <b>{m.title}</b>
                {m.note}
                <button className="push" onClick={() => edit(m)}>
                  {tr('Düzenle')}
                </button>
              </div>
            )
          );
        })}
        {mark && <MarkForm {...mark} close={() => edit(undefined)} />}
      </div>
    );
  if (route === 'settings' && location.search === '?welcome')
    return (
      <div className="panel stack">
        <h1>{t('Neler okumayı seversin?', 'What do you enjoy reading?')}</h1>
        <p>
          {t(
            'Seçtiğin türler önerilerini şekillendirir. İstediğin zaman ayarlardan değiştirebilirsin.',
            'Choose genres for your recommendations. You can change these in Settings.',
          )}
        </p>
        <Chips items={genres.map((g) => g.name)} selected={p.genres} on={(genres) => pref({ genres })} />
        <div className="row">
          <button onClick={() => go('/')}>{t('Atla', 'Skip')}</button>
          <button className="primary" onClick={() => go('/')}>
            {t('Başla', 'Start')}
          </button>
        </div>
      </div>
    );
  if (route === 'settings')
    return (
      <div className="stack">
        <h1>{t('Ayarlar', 'Settings')}</h1>
        <div className="columns">
          <div className="panel stack">
            <h2>{t('Görünüm', 'Appearance')}</h2>
            <Pick label={tr('Tema')} value={p.theme} items={themes} on={(theme) => pref({ theme })} />
            <label>
              {tr('Vurgu')}{' '}
              <input type="color" value={p.accent} onChange={(e) => pref({ accent: e.target.value })} />
            </label>
            <Pick label={tr('Dil')} value={p.lang} items={['TR', 'EN']} on={(lang) => pref({ lang })} />
            <label>
              <input type="checkbox" checked={p.motion} onChange={() => pref({ motion: !p.motion })} />{' '}
              {tr('Animasyonlar')}
            </label>
            <label>
              <input
                type="checkbox"
                checked={p.compact}
                onChange={() => pref({ compact: !p.compact })}
              />{' '}
              {tr('Kompakt görünüm')}
            </label>
          </div>
          <div className="panel stack">
            <h2>{tr('Okuyucu')}</h2>
            <ReadingOptions />
          </div>
        </div>
        <div className="panel stack">
          <h2>{tr('Favori türler')}</h2>
          <Chips
            items={genres.map((g) => g.name)}
            selected={p.genres}
            on={(genres) => pref({ genres })}
          />
          <Pick
            label={tr('Tercih edilen format')}
            value={p.format}
            items={['', ...formats]}
            on={(format) => pref({ format })}
          />
          <h2>{tr('Bildirimler')}</h2>
          <Chips
            items={kinds}
            selected={kinds.filter((k) => !p.muted.includes(k))}
            on={(xs) => pref({ muted: kinds.filter((k) => !xs.includes(k)) })}
          />
        </div>
        {u ? <Account /> : <button onClick={() => go('/login')}>{tr('Giriş Yap')}</button>}
      </div>
    );
  if (!u)
    return (
      <form
        className="panel auth stack"
        onSubmit={async (e) => {
          e.preventDefault();
          if (
            await act(
              register ? 'register' : 'login',
              Object.fromEntries(new FormData(e.currentTarget)),
              'Hoş geldin!',
            )
          ) {
            const target = sessionStorage.getItem('return');
            sessionStorage.removeItem('return');
            go(
              register
                ? '/settings?welcome'
                : target?.startsWith('/') && !target.startsWith('//')
                  ? target
                  : '/',
            );
          }
        }}
      >
        <img width="54" src="/logo.svg" alt="Yomira" />
        <h1>{register ? t('Kayıt Ol', 'Sign up') : t('Giriş Yap', 'Sign in')}</h1>
        {register && (
          <input required name="name" minLength={3} maxLength={30} placeholder={tr('Kullanıcı adı')} />
        )}
        <input type="email" name="email" required placeholder={tr('E-posta')} />
        <input
          type="password"
          required
          minLength={8}
          name="password"
          placeholder={tr('Parola (en az 8 karakter)')}
        />
        <button className="primary">{register ? tr('Kayıt Ol') : tr('Giriş Yap')}</button>
        <button type="button" onClick={() => go(register ? '/login' : '/register')}>
          {register ? tr('Giriş Yap') : tr('Kayıt Ol')}
        </button>
      </form>
    );
  if (route === 'collections') return <Collections />;
  if (route === 'notifications')
    return (
      <div className="stack">
        <h1>{tr('Bildirimler')}</h1>
        <div className="row wrap">
          <button onClick={() => filter(!only)}>{only ? tr('Tümü') : tr('Okunmamış')}</button>
          <button onClick={() => act('seen')}>{tr('Tümünü okundu işaretle')}</button>
        </div>
        {!u.notification.length && <Empty>{tr('Henüz bildirim yok.')}</Empty>}
        {u.notification
          .filter((n) => !only || !n.seen)
          .map((n) => (
            <button key={n.id} className={n.seen ? '' : 'on'} onClick={() => act('seen', { id: n.id })}>
              {tr(n.kind)} · {n.body}
              <small className="push">{new Date(n.created).toLocaleString('tr')}</small>
            </button>
          ))}
      </div>
    );
  const recent = progress
    .map((x) => books.find((b) => b.id === x.mangaId))
    .filter((b, i, a): b is (typeof books)[number] => !!b && a.indexOf(b) === i);
  const votes = books.filter((b) => b.mine),
    top = genres
      .map((g) => ({ name: g.name, n: recent.filter((b) => b.genres.includes(g.name)).length }))
      .filter((x) => x.n)
      .sort((a, b) => b.n - a.n)
      .slice(0, 4);
  const months = Array.from({ length: 6 }, (_, i) => {
    const now = new Date(),
      d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    return {
      label: d.toLocaleString('tr', { month: 'short' }),
      count: u.pageVisit.filter(
        (x) =>
          new Date(x.created).getMonth() === d.getMonth() &&
          new Date(x.created).getFullYear() === d.getFullYear(),
      ).length,
    };
  });
  return (
    <div className="stack">
      <div className="detail">
        <Img className="back" src={u.banner || '/art/moon.webp'} />
        <div className="shade" />
        <Img className="avatar" src={u.avatar || '/art/c3.webp'} />
        <div className="stack">
          <h1>{u.name}</h1>
          {u.bio}
          <button onClick={() => go('/settings')}>{tr('Profili düzenle')}</button>
        </div>
      </div>
      <div className="metrics">
        {[
          recent.length,
          u.libraryEntry.filter((x) => x.status === shelves[2]).length,
          progress.length,
          u.pageVisit.length,
          votes.length ? (votes.reduce((a, b) => a + b.mine, 0) / votes.length).toFixed(1) : '–',
        ].map((x, i) => (
          <div className="panel" key={i}>
            <h2>{x}</h2>
            {tr(['Okunan seri', 'Tamamladım', 'Açılan bölüm', 'Farklı sayfa', 'Ortalama puan'][i])}
          </div>
        ))}
      </div>
      <div className="panel stack">
        <h2>{tr('Aylık aktivite')}</h2>
        {months.map((m) => (
          <div className="row" key={m.label}>
            {m.label}
            <progress max={Math.max(1, ...months.map((x) => x.count))} value={m.count} />
            {m.count}
          </div>
        ))}
        {tr('En çok okunan türler ·')} {top.map((x) => x.name + ' (' + x.n + ')').join(', ') || '–'}
      </div>
      <h2>{tr('Son okunanlar')}</h2>
      <div className="gridBooks">
        {recent.map((b) => (
          <Card key={b.id} b={b} history />
        ))}
      </div>
    </div>
  );
}
