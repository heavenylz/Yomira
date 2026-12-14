import { translate } from './i18n';
import { useState } from 'react';
import { useApp, Chips, Modal, Pick, Upload, Img } from './ui';
import { formats, states, audiences } from './shared';
import type { Book } from './state';
function BookForm({ b, close }: { b?: Book; close: () => void }) {
  const tr = translate(useApp().p.lang);

  const { act, data } = useApp();
  const [form, set] = useState({
    title: b?.title || '',
    aliases: b?.aliases.join(', ') || '',
    author: b?.author || '',
    artist: b?.artist || '',
    description: b?.description || '',
    cover: b?.cover || '',
    banner: b?.banner || '',
    year: b?.year || 2026,
    language: b?.language || 'TR',
    format: b?.format || formats[0],
    audience: b?.audience || audiences[0],
    status: b?.status || states[0],
    genres: b?.genres || [],
  });
  return (
    <Modal title={b ? tr('Seriyi düzenle') : tr('Yeni seri')} close={close}>
      {(['title', 'aliases', 'author', 'artist', 'year', 'language'] as const).map((k, i) => (
        <label key={k}>
          {tr(['Başlık', 'Alternatif adlar (virgülle ayır)', 'Yazar', 'Çizer', 'Yıl', 'Dil'][i])}
          <input value={form[k]} onChange={(e) => set({ ...form, [k]: e.target.value })} />
        </label>
      ))}
      <textarea
        placeholder={tr('Açıklama')}
        value={form.description}
        onChange={(e) => set({ ...form, description: e.target.value })}
      />
      {(['format', 'audience', 'status'] as const).map((k, i) => (
        <Pick
          key={k}
          label={k}
          items={[formats, audiences, states][i]}
          value={form[k]}
          on={(v) => set({ ...form, [k]: v })}
        />
      ))}
      <Chips
        items={data.genres.map((g) => g.name)}
        selected={form.genres}
        on={(genres) => set({ ...form, genres })}
      />
      <Upload label={tr('Kapak')} on={(a) => set((prev) => ({ ...prev, cover: a[0] }))} />
      <Upload
        label={tr('Banner (isteğe bağlı)')}
        on={(a) => set((prev) => ({ ...prev, banner: a[0] }))}
      />
      <div className="thumbs">
        {[form.cover, form.banner].map((x, i) => x && <Img key={i} src={x} />)}
      </div>
      <button
        className="primary"
        onClick={async () => {
          if (
            await act('book', {
              ...form,
              year: +form.year,
              id: b?.id,
              aliases: form.aliases
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean),
              banner: form.banner || form.cover,
            })
          )
            close();
        }}
      >
        {tr('Kaydet')}
      </button>
    </Modal>
  );
}
function ChapterForm({ b, close }: { b: Book; close: () => void }) {
  const tr = translate(useApp().p.lang);

  const { act } = useApp(),
    [pages, set] = useState<string[]>([]),
    [number, num] = useState(Math.max(0, ...[...b.chapters, ...b.drafts].map((c) => c.number)) + 1),
    [title, name] = useState(''),
    [published, publish] = useState(false);
  function move(i: number, j: number) {
    if (j < 0 || j >= pages.length) return;
    const next = pages.slice();
    next.splice(j, 0, ...next.splice(i, 1));
    set(next);
  }
  return (
    <Modal title={b.title} close={close}>
      <input
        type="number"
        aria-label={tr('Bölüm no')}
        value={number}
        onChange={(e) => num(+e.target.value)}
      />
      <input placeholder={tr('Bölüm adı')} value={title} onChange={(e) => name(e.target.value)} />
      <Upload multiple label={tr('Bölüm sayfaları')} on={(urls) => set((prev) => [...prev, ...urls])} />
      <div className="thumbs">
        {pages.map((src, i) => (
          <div
            key={src}
            draggable
            onDragStart={(e) => e.dataTransfer.setData('text/plain', String(i))}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              move(+e.dataTransfer.getData('text/plain'), i);
            }}
          >
            <Img src={src} />
            <button onClick={() => move(i, i - 1)}>←</button>
            {i + 1}
            <button onClick={() => move(i, i + 1)}>→</button>
            <button
              onClick={() => {
                if (confirm('Kaldırılsın mı?')) set(pages.filter((x) => x !== src));
              }}
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <label>
        <input type="checkbox" checked={published} onChange={() => publish(!published)} />{' '}
        {tr('Hemen yayınla')}
      </label>
      <button
        className="primary"
        disabled={!pages.length || !title}
        onClick={async () => {
          if (await act('chapter', { mangaId: b.id, number, title, published, pages })) close();
        }}
      >
        {published ? tr('Yayınla') : tr('Taslak kaydet')}
      </button>
    </Modal>
  );
}
export default function Admin() {
  const tr = translate(useApp().p.lang);

  const {
      data: { books, users, genres },
      act,
    } = useApp(),
    [tab, set] = useState('Özet'),
    [edit, open] = useState<number>(),
    [chapter, create] = useState<Book>(),
    [text, write] = useState('');
  const reported = books.flatMap((b) =>
    b.reviews.filter((r) => r.reports).map((r) => ({ ...r, title: b.title })),
  );
  function remove(op: string, id: number) {
    if (confirm('Kalıcı olarak silinsin mi?')) act(op, { id, remove: true });
  }
  return (
    <div className="stack">
      <h1>{tr('Yönetim')}</h1>
      <div className="row wrap">
        {['Özet', 'Seriler', 'Türler', 'Kullanıcılar', 'Bildirimler', 'Raporlar'].map((x) => (
          <button
            key={x}
            className={tab === x ? 'on' : ''}
            onClick={() => {
              set(x);
              write('');
            }}
          >
            {tr(x)}
          </button>
        ))}
      </div>
      {tab === 'Özet' && (
        <>
          <div className="metrics">
            {[
              users.length,
              books.length,
              books.flatMap((b) => b.chapters).length,
              books.flatMap((b) => b.rating).length,
              books.reduce((s, b) => s + b.views, 0),
            ].map((n, i) => (
              <div key={i} className="panel">
                <h2>{n}</h2>
                {tr(['Kullanıcı', 'Seri', 'Yayında', 'Puan', 'Bölüm okuması'][i])}
              </div>
            ))}
          </div>
          <h2>{tr('Popüler')}</h2>
          {[...books]
            .sort((a, b) => b.views - a.views)
            .slice(0, 5)
            .map((b) => (
              <div className="row" key={b.id}>
                {b.title}
                <progress value={b.views} max={Math.max(1, ...books.map((x) => x.views))} />
                {b.views}
              </div>
            ))}
          <h2>{tr('Son eklenenler')}</h2>
          {[...books]
            .sort((a, b) => b.created.localeCompare(a.created))
            .slice(0, 5)
            .map((b) => b.title)
            .join(' • ')}
        </>
      )}
      {tab === 'Seriler' && (
        <>
          <button className="primary" onClick={() => open(0)}>
            {tr('+ Yeni seri')}
          </button>
          {books.map((b) => (
            <div key={b.id} className="panel stack">
              <div className="row wrap">
                <b>{b.title}</b>
                <button className="push" onClick={() => open(b.id)}>
                  {tr('Düzenle')}
                </button>
                <button onClick={() => create(b)}>{tr('+ Bölüm')}</button>
                <button className="danger" onClick={() => remove('deleteBook', b.id)}>
                  {tr('Sil')}
                </button>
              </div>
              {[...b.drafts, ...b.chapters].map((c) => (
                <div className="row wrap" key={c.id}>
                  {c.number}. {c.title} · {c.published ? tr('Yayında') : tr('Taslak')}
                  {!c.published && (
                    <button onClick={() => act('publish', { id: c.id })}>{tr('Yayınla')}</button>
                  )}
                  <button onClick={() => remove('deleteChapter', c.id)}>{tr('Sil')}</button>
                </div>
              ))}
            </div>
          ))}
        </>
      )}
      {(tab === 'Türler' || tab === 'Bildirimler') && (
        <div className="row wrap">
          <input aria-label={tab} value={text} onChange={(e) => write(e.target.value)} />
          <button
            onClick={async () => {
              if (await act(tab === 'Türler' ? 'genre' : 'announce', { name: text, body: text }))
                write('');
            }}
          >
            {tab === 'Türler' ? tr('Tür ekle') : tr('Duyuru yayınla')}
          </button>
        </div>
      )}
      {tab === 'Türler' && (
        <div className="row wrap">
          {genres.map((g) => (
            <button key={g.id} onClick={() => remove('deleteGenre', g.id)}>
              {g.name} ×
            </button>
          ))}
        </div>
      )}
      {tab === 'Kullanıcılar' &&
        users.map((x) => (
          <div key={x.id} className="row panel">
            {x.name} · {x.role}
            {x.role !== 'ADMIN' && (
              <button className="push" onClick={() => act('block', { id: x.id, blocked: !x.blocked })}>
                {x.blocked ? tr('Etkinleştir') : tr('Askıya al')}
              </button>
            )}
          </div>
        ))}
      {tab === 'Raporlar' &&
        (reported.length
          ? reported.map((r) => (
              <div className="panel stack" key={r.id}>
                {r.title} · {r.user.name} ({r.reports})
                <details>
                  <summary>{tr('İçeriği göster')}</summary>
                  {r.body}
                </details>
                <button onClick={() => remove('moderate', r.id)}>{tr('İncelemeyi sil')}</button>
                <button onClick={() => act('moderate', { id: r.id })}>{tr('Raporu kapat')}</button>
              </div>
            ))
          : 'Açık rapor yok.')}
      {edit !== undefined && (
        <BookForm b={books.find((b) => b.id === edit)} close={() => open(undefined)} />
      )}
      {chapter && <ChapterForm b={chapter} close={() => create(undefined)} />}
    </div>
  );
}
