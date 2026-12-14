import { test, expect, type Page, type APIRequestContext } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Data } from '../src/state';
const headers = { 'x-yomira': '1', origin: 'http://127.0.0.1:3177' };
async function state(api: APIRequestContext): Promise<Data> {
  return (await api.get('/api/state')).json();
}
async function login(api: APIRequestContext, i = 1) {
  const [email, password] = readFileSync('test-accounts.txt', 'utf8').split('\n')[i].split(/\s+/);
  expect(
    (await api.post('/api/state', { headers, data: { op: 'login', email, password } })).ok(),
  ).toBeTruthy();
}
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).first();
test('Kayıt, profil, kütüphane, puan, koleksiyon ve oturum', async ({ page: p }) => {
  await p.goto('/register');
  await p.getByPlaceholder('Kullanıcı adı').fill('OkurTest');
  await p.getByPlaceholder('E-posta').fill('new@example.test');
  await p.getByPlaceholder(/Parola/).fill('gecici-test');
  await button(p, 'Kayıt Ol').click();
  await expect(p).toHaveURL(/settings/);
  await button(p, 'Tema').click();
  await expect.poll(async () => (await state(p.request)).preferences.theme).toBe('Açık');
  await p.goto('/manga/1');
  await button(p, 'Kütüphaneme Ekle').click();
  await expect(button(p, 'Kütüphanemde')).toBeVisible();
  await button(p, 'Puan Ver').click();
  await button(p, '10 — Başyapıt').click();
  await expect(button(p, '10/10')).toBeVisible();
  const snap = await state(p.request),
    b = snap.books[0];
  expect(b.score).toBeCloseTo(b.rating.reduce((a, b) => a + b, 0) / b.rating.length);
  expect(snap.account?.libraryEntry.length).toBe(1);
  await p.goto('/collections');
  await button(p, '+ Yeni koleksiyon').click();
  await p.getByPlaceholder('Koleksiyon adı').fill('Hafta sonu');
  await button(p, 'Kaydet').click();
  await p.getByLabel('Seri ekle').selectOption('1');
  await expect(p.locator('.card')).toHaveCount(1);
  await button(p, 'Profil menüsü').click();
  await button(p, 'Çıkış Yap').click();
  await expect.poll(async () => (await state(p.request)).account).toBeNull();
  await p.goto('/login');
  await p.getByPlaceholder('E-posta').fill('new@example.test');
  await p.getByPlaceholder(/Parola/).fill('gecici-test');
  await button(p, 'Giriş Yap').click();
  await expect(p.locator('.hero')).toBeVisible();
  await expect(p.locator('html')).toHaveAttribute('data-theme', 'Açık');
});
test('Keşfet, birleşik URL filtreleri ve yazım hatalı arama', async ({ page: p }) => {
  await p.goto('/discover');
  await button(p, 'Filtreler').click();
  await button(p, 'Fantastik').click();
  await button(p, 'Manga').click();
  await p.reload();
  await expect(p.locator('.card').first()).toContainText('Echoes');
  expect(p.url()).toContain('format=Manga');
  expect(p.url()).toContain('genre=Fantastik');
  await p.keyboard.press('Control+k');
  await p.getByRole('dialog').getByRole('textbox').fill('Echos of the Moon');
  await expect(p.locator('.result').first()).toContainText('Echoes');
  await p.keyboard.press('Enter');
  await expect(p).toHaveURL(/manga\/1/);
});
test('Misafir, 3D geçiş kilidi, dört mod, yer imi, yeniden açma', async ({ page: p }) => {
  await p.goto('/reader/1/1');
  const count = p.locator('.rBottom b');
  await expect(count).toHaveText('1 / 4');
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('ArrowRight');
  await expect(p.locator('.turn.moving')).toHaveCount(1);
  await expect(count).toHaveText('2 / 4');
  await p.keyboard.press('b');
  await p.getByPlaceholder('Kısa not').fill('Tapınak');
  await button(p, 'Kaydet').click();
  await expect(p.locator('.ribbon')).toHaveCount(1);
  for (const mode of ['Tek sayfa', 'Çift sayfa', 'Webtoon', '3D']) {
    await p.keyboard.press('m');
    await expect(p.locator('.rBottom select')).toHaveValue(mode);
    if (mode === 'Çift sayfa') await expect(p.locator('.leaf')).toHaveCount(2);
    if (mode === 'Webtoon') await expect(p.locator('.webpage')).toHaveCount(4);
  }
  await p.keyboard.press('End');
  await expect(count).toHaveText('4 / 4');
  await p.reload();
  await expect(count).toHaveText('4 / 4');
  await p.goto('/bookmarks');
  await p
    .getByText(/Echoes/)
    .first()
    .click();
  await expect(count).toHaveText('2 / 4');
});
test('Hesap ilerlemesi, yetki ve kişisel verilerin ayrılması', async ({ browser }) => {
  const a = await browser.newContext();
  await login(a.request);
  const p = await a.newPage();
  await p.goto('/reader/1/1');
  await expect(p.locator('.leaf')).toBeVisible();
  await p.keyboard.press('End');
  await expect.poll(async () => (await state(a.request)).account?.readingProgress[0].page).toBe(4);
  const saved = await a.storageState();
  await a.close();
  const ctx = await browser.newContext({ storageState: saved });
  const page = await ctx.newPage();
  await page.goto('/reader/1/1');
  await expect(page.locator('.rBottom b')).toHaveText('4 / 4');
  await page.goto('/admin');
  await expect(page.getByText(/404/)).toBeVisible();
  expect(
    (await ctx.request.post('/api/state', { headers, data: { op: 'genre', name: 'test' } })).status(),
  ).toBe(403);
  expect((await ctx.request.post('/api/state', { data: { op: 'logout' } })).status()).toBe(403);
  await ctx.close();
});
test('Admin seri ekler, sayfa yükler, taslağı yayınlar ve bildirir', async ({ page: p, request }) => {
  await login(p.request, 0);
  await p.goto('/admin');
  await button(p, 'Seriler').click();
  await button(p, '+ Yeni seri').click();
  const d = p.getByRole('dialog');
  for (const [key, value] of [
    ['Başlık', 'Yomira Test'],
    ['Yazar', 'A'],
    ['Çizer', 'B'],
  ])
    await d.getByLabel(key).fill(value);
  await d.getByPlaceholder('Açıklama').fill('Tanıtım');
  await button(p, 'Aksiyon').click();
  await d.locator('input[type=file]').first().setInputFiles('public/art/c0.webp');
  await expect(d.locator('img')).toHaveCount(1);
  await button(p, 'Kaydet').click();
  const row = p.locator('.panel').filter({ hasText: 'Yomira Test' });
  await row.getByText('+ Bölüm').click();
  await d.getByPlaceholder('Bölüm adı').fill('İlk');
  await d.locator('input[type=file]').setInputFiles(['public/art/p0-0.webp', 'public/art/p0-1.webp']);
  await expect(d.locator('img')).toHaveCount(2);
  await button(p, 'Taslak kaydet').click();
  await expect(row).toContainText('Taslak');
  const draft = (await state(p.request)).books.at(-1)!.drafts[0];
  expect((await state(request)).books.at(-1)!.drafts).toHaveLength(0);
  expect((await request.get(draft.chapterPage[0].src)).status()).toBe(404);
  await row.getByText('Yayınla').click();
  await expect(row).toContainText('Yayında');
  expect((await state(request)).books.at(-1)!.chapters[0].chapterPage).toHaveLength(2);
  expect((await request.get(draft.chapterPage[0].src)).status()).toBe(200);
  await login(request);
  expect((await state(request)).account?.notification.some((n) => n.body === 'Yomira Test')).toBe(true);
});
test('Ekran genişlikleri ve eksik görsel', async ({ page: p }) => {
  await p.route('**/c0.webp', (r) => r.abort());
  await p.goto('/');
  await expect(p.locator('.poster .missing').first()).toBeVisible();
  for (const [width, height] of [
    [2560, 1440],
    [1920, 1080],
    [1366, 768],
    [820, 1180],
    [390, 844],
    [360, 800],
  ]) {
    await p.setViewportSize({ width, height });
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await button(p, 'Okumaya Başla').click();
  await expect(p.locator('.reader')).toBeVisible();
});
test('Sürükleme, ters yön ve Webtoon kaydırma kaydı', async ({ page: p }) => {
  await p.goto('/reader/1/1');
  const leaf = p.locator('.leaf');
  await expect(leaf).toBeVisible();
  await p.waitForTimeout(450);
  const box = (await leaf.boundingBox())!;
  await p.mouse.move(box.x + box.width - 12, box.y + box.height - 15);
  await p.mouse.down();
  await p.mouse.move(box.x + 20, box.y + box.height / 2, { steps: 8 });
  await p.mouse.up();
  await expect(p.locator('.rBottom b')).toHaveText('2 / 4');
  await p.getByTitle('Okuyucu ayarları').click();
  await p.getByLabel('Sağdan sola').check();
  await p.keyboard.press('Escape');
  await p.keyboard.press('ArrowLeft');
  await expect(p.locator('.rBottom b')).toHaveText('3 / 4');
  await p.locator('.rBottom select').selectOption('Webtoon');
  await p.waitForSelector('.webpage');
  await p.waitForTimeout(500);
  await p.locator('.viewport').evaluate((el) => (el.scrollTop = 1350));
  await p.waitForTimeout(450);
  await p.reload();
  await expect.poll(() => p.locator('.viewport').evaluate((el) => el.scrollTop)).toBe(1350);
});
test('İnceleme, spoiler, bildirim, moderasyon ve puan güncelleme', async ({ browser }) => {
  const contexts = await Promise.all([browser.newContext(), browser.newContext(), browser.newContext()]);
  const [author, reader, admin] = contexts.map((c) => c.request);
  await login(author);
  await login(admin, 0);
  const post = async (api: APIRequestContext, op: string, b: Record<string, unknown>) => {
    const r = await api.post('/api/state', { headers, data: { op, ...b } });
    expect(r.ok()).toBeTruthy();
  };
  await post(reader, 'register', {
    email: 'second@example.test',
    name: 'SecondReader',
    password: 'temporary',
  });
  for (const score of [7, 9]) await post(author, 'rating', { mangaId: 2, score });
  expect((await state(author)).books[1].mine).toBe(9);
  await post(author, 'rating', { mangaId: 2, remove: true });
  expect((await state(author)).books[1].mine).toBe(0);
  await post(author, 'review', { mangaId: 1, body: 'Gizli final', spoiler: true });
  const id = (await state(author)).books[0].reviews[0].id;
  const p = await contexts[1].newPage();
  await p.goto('/manga/1');
  await button(p, 'Değerlendirmeler').click();
  await expect(p.getByText('Gizli final', { exact: true })).not.toBeVisible();
  await p.getByText('Spoiler • Göster').click();
  await expect(p.locator('details[open]')).toContainText('Gizli final');
  await post(reader, 'vote', { id });
  await post(reader, 'report', { id });
  expect((await state(author)).account?.notification[0].kind).toBe('Etkileşim');
  expect((await state(admin)).books[0].reviews[0].reports).toBe(1);
  await post(admin, 'moderate', { id, remove: true });
  expect((await state(reader)).books[0].reviews).toHaveLength(0);
  await Promise.all(contexts.map((x) => x.close()));
});
test('Dokunmatik görünümde gezinme, İngilizce ve kaydırma', async ({ browser }) => {
  const ctx = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  const p = await ctx.newPage();
  await p.goto('/');
  await button(p, 'Menü').tap();
  await p.locator('aside').getByText('Ayarlar').tap();
  await p.getByLabel('Dil', { exact: true }).selectOption('EN');
  await p.reload();
  await expect(p.getByText('Appearance')).toBeVisible();
  await p.goto('/reader/1/1');
  await expect(p.locator('.leaf')).toBeVisible();
  await p.waitForTimeout(400);
  const box = (await p.locator('.leaf').boundingBox())!;
  const cdp = await ctx.newCDPSession(p);
  for (const [type, dx] of [
    ['touchStart', 0.9],
    ['touchMove', 0.65],
    ['touchMove', 0.15],
    ['touchEnd', 0],
  ] as const) {
    await cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: dx ? [{ x: box.x + dx * box.width, y: box.y + box.height * 0.6 }] : [],
    });
  }
  await expect(p.locator('.rBottom b')).toHaveText('2 / 4');
  await ctx.close();
});
test('Katalog bütünlüğü ve sahte görsel reddi', async ({ request }) => {
  const snap = await state(request);
  expect(snap.books.length).toBeGreaterThanOrEqual(24);
  expect(snap.books.filter((b) => b.chapters.length > 1).length).toBeGreaterThanOrEqual(6);
  const urls = new Set(
    snap.books.flatMap((b) => [
      b.cover,
      b.banner,
      ...b.chapters.flatMap((c) => c.chapterPage.map((p) => p.src)),
    ]),
  );
  for (const url of urls) expect((await request.get(url)).ok()).toBeTruthy();
  await login(request);
  const bad = await request.post('/api/state', {
    headers,
    multipart: { file: { name: 'bad.png', mimeType: 'image/png', buffer: Buffer.from('invalid') } },
  });
  expect(bad.status()).toBe(400);
});
test('Favoriler, toplu durum, not güncelleme ve yetkisiz düzenleme', async ({ browser }) => {
  const a = await browser.newContext(),
    b = await browser.newContext();
  await login(a.request);
  await login(b.request, 0);
  const send = async (op: string, payload: Record<string, unknown>) =>
    expect(
      (await a.request.post('/api/state', { headers, data: { op, ...payload } })).ok(),
    ).toBeTruthy();
  await send('favorite', { mangaId: 1 });
  await send('favorite', { mangaId: 1 });
  await send('library', { ids: [1, 2], status: 'Tekrar Okuyorum' });
  await send('collection', { name: 'Özel', color: '#123456', icon: '★', description: 'Kişisel' });
  await send('mark', { chapterId: 1, page: 2, title: 'Çan', note: 'Bir' });
  await send('mark', { chapterId: 1, page: 2, title: 'Çan', note: 'İki' });
  const u = (await state(a.request)).account!;
  expect(u.favorite).toHaveLength(1);
  expect(u.libraryEntry.filter((x) => x.status === 'Tekrar Okuyorum')).toHaveLength(2);
  expect(u.bookmark).toHaveLength(1);
  expect(u.bookmark[0].note).toBe('İki');
  expect(
    (
      await b.request.post('/api/state', {
        headers,
        data: { op: 'item', id: u.collection[0].id, mangaId: 1 },
      })
    ).ok(),
  ).toBe(false);
  expect((await state(b.request)).account?.bookmark).toHaveLength(0);
  await send('mark', { chapterId: 1, page: 2, remove: true });
  expect((await state(a.request)).account?.bookmark).toHaveLength(0);
  await a.close();
  await b.close();
});
