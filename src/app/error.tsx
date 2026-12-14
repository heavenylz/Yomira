'use client';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="splash">
      <img src="/logo.svg" alt="Yomira" />
      500 • Sayfa yüklenemedi<button onClick={reset}>Tekrar dene</button>
    </div>
  );
}
