import '@fontsource-variable/manrope';
import '@fontsource-variable/outfit';
import './style.css';
export const metadata = {
  title: 'Yomira • ヨミラ',
  description: 'Her sayfa, yeni bir dünya.',
  icons: { icon: '/logo.svg' },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
