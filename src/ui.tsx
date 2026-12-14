import { translate } from './i18n';
import { createContext, useContext, useRef, useState, useEffect, type ReactNode } from 'react';
import type { Data, Book } from './state';
import type { Position, Mark, Preferences } from './shared';
import { X, ImageOff } from 'lucide-react';
export type Payload = Record<string, unknown>;
export const Context = createContext<{
  data: Data;
  p: Preferences;
  pref: (value: Partial<Preferences>) => void;
  go: (url: string) => void;
  toast: (msg: string) => void;
  act: (op: string, b?: Payload, msg?: string) => Promise<boolean>;
  progress: Position[];
  marks: Mark[];
  save: (pos: Position, pages: number[]) => void;
  mark: (m: Mark, remove?: boolean) => void;
  read: (book: Book, chapter?: number, page?: number) => void;
  t: (tr: string, en: string) => string;
}>(null!);
export const useApp = () => useContext(Context);
export const toggle = <T,>(values: T[], item: T) =>
  values.includes(item) ? values.filter((x) => x !== item) : [...values, item];
export async function request(op: string, b: Payload | FormData = {}) {
  const file = b instanceof FormData;
  const r = await fetch('/api/state', {
    method: 'POST',
    headers: { 'x-yomira': '1', ...(!file ? { 'content-type': 'application/json' } : {}) },
    body: file ? b : JSON.stringify({ op, ...b }),
    keepalive: !file,
  });
  const json = await r.json();
  if (!r.ok) throw Error(json.error || 'Bağlantı hatası');
  return json;
}
export function Img({
  src,
  alt = '',
  className = '',
  lazy = true,
}: {
  src: string;
  alt?: string;
  className?: string;
  lazy?: boolean;
}) {
  const [fail, set] = useState('');
  return fail === src ? (
    <span className={'missing ' + className}>
      <ImageOff /> {alt}
    </span>
  ) : (
    <img
      draggable={false}
      className={className}
      src={src}
      alt={alt}
      loading={lazy ? 'lazy' : 'eager'}
      onError={() => set(src)}
    />
  );
}
export function Modal({
  children,
  close,
  title,
}: {
  children: ReactNode;
  close: () => void;
  title: string;
}) {
  const tr = translate(useApp().p.lang);

  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="stack">
        <div className="dialogFeedback" role="status" />
        <div className="row">
          <h2>{title}</h2>
          <button className="push icon" aria-label={tr('Kapat')} onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Pick({
  items,
  value,
  on,
  label,
}: {
  items: string[];
  value: string;
  on: (s: string) => void;
  label: string;
}) {
  const tr = translate(useApp().p.lang);

  return (
    <select aria-label={label} value={value} onChange={(e) => on(e.target.value)}>
      {items.map((x) => (
        <option key={x} value={x}>
          {tr(x || label)}
        </option>
      ))}
    </select>
  );
}
export function Chips({
  items,
  selected,
  on,
}: {
  items: string[];
  selected: string[];
  on: (s: string[]) => void;
}) {
  const tr = translate(useApp().p.lang);

  return (
    <div className="row wrap">
      {items.map((x) => (
        <button
          type="button"
          key={x}
          aria-pressed={selected.includes(x)}
          className={selected.includes(x) ? 'on' : ''}
          onClick={() => on(toggle(selected, x))}
        >
          {tr(x)}
        </button>
      ))}
    </div>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <img alt="" src="/logo.svg" />
      {children}
    </div>
  );
}
export function Upload({
  label,
  on,
  multiple = false,
}: {
  label: string;
  on: (src: string[]) => void;
  multiple?: boolean;
}) {
  const { toast } = useApp(),
    [busy, set] = useState(false);
  return (
    <label>
      {busy ? 'Yükleniyor…' : label}
      <input
        type="file"
        accept="image/webp,image/jpeg,image/png"
        disabled={busy}
        multiple={multiple}
        onChange={async (e) => {
          const files = Array.from(e.target.files || []).sort((a, b) =>
            a.name.localeCompare(b.name, 'tr', { numeric: true }),
          );
          e.target.value = '';
          set(true);
          try {
            const urls = [];
            for (const f of files) {
              const form = new FormData();
              form.append('file', f);
              if (multiple) form.append('page', '1');
              urls.push((await request('upload', form)).url);
            }
            if (urls.length) on(urls);
          } catch {
            toast('Yüklenemedi. PNG, JPEG veya WebP, en fazla 8 MB.');
          } finally {
            set(false);
          }
        }}
      />
    </label>
  );
}
