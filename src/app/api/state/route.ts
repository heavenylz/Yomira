import { snapshot, current } from '../../../state';
import { db, hash, verify, digest } from '../../../db';
import { audiences, formats, states, shelves, kinds, modes, themes, fits } from '../../../shared';
import { cookies } from 'next/headers';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import sharp from 'sharp';
export const dynamic = 'force-dynamic';
const int = z.number().int().positive().max(2147483647),
  str = z.string().trim().min(1).max(140),
  name = str.min(3).max(30),
  pass = z.string().min(8).max(128),
  color = z.string().regex(/^#[a-f0-9]{6}$/i);
const media = z.string().regex(/^\/(art\/[a-z0-9-]+\.webp|api\/media\/\d+)$/);
const error = (message: string, status = 400) => Response.json({ error: message }, { status });
const ok = () => Response.json({ ok: true });
// Single-process limits for the local demo.
const limits = new Map<string, { end: number; count: number }>();
function limited(key: string, max: number) {
  const now = Date.now();
  if (limits.size > 5000) for (const [k, x] of limits) if (x.end < now) limits.delete(k);
  let l = limits.get(key);
  if (!l || l.end < now) {
    l = { end: now + 60000, count: 0 };
    limits.set(key, l);
  }
  return ++l.count > max;
}
async function notify(kind: string, body: string, targets?: number[]) {
  const users = await db.user.findMany({
    where: targets ? { id: { in: targets } } : {},
    select: { id: true, userPreferences: true },
  });
  const data = users
    .filter(
      (u) =>
        !z
          .object({ muted: z.array(str) })
          .safeParse(u.userPreferences?.data)
          .data?.muted.includes(kind),
    )
    .map((u) => ({ userId: u.id, kind, body }));
  if (data.length) await db.notification.createMany({ data });
}
async function chapterNotice(mangaId: number, title: string) {
  const m = await db.manga.findUniqueOrThrow({
    where: { id: mangaId },
    include: { libraryEntry: true, favorite: true },
  });
  await notify(
    kinds[0],
    m.title + ' • ' + title,
    [...m.libraryEntry, ...m.favorite].map((x) => x.userId),
  );
}
export async function GET() {
  return Response.json(await snapshot(), { headers: { 'Cache-Control': 'private,no-store' } });
}
export async function POST(req: Request) {
  try {
    const origin = req.headers.get('origin');
    if (
      !origin ||
      new URL(origin).host !== req.headers.get('host') ||
      req.headers.get('x-yomira') !== '1'
    )
      return error('İstek reddedildi', 403);
    const me = await current(),
      admin = me?.role === 'ADMIN',
      jar = await cookies();
    if (limited('api:' + (me?.id || 'guest'), 240)) return error('Bir dakika sonra tekrar dene', 429);
    const size = Number(req.headers.get('content-length'));
    if (!size || size > 8500000) return error('Dosya çok büyük');
    if (req.headers.get('content-type')?.startsWith('multipart/form-data')) {
      if (!me) return error('Giriş gerekli', 401);
      const form = await req.formData(),
        file = form.get('file'),
        privatePage = form.has('page');
      if (privatePage && !admin) return error('Yetkin yok', 403);
      if (!(file instanceof File) || file.size > 8388608 || !file.name.match(/\.(png|webp|jpe?g)$/i))
        return error('PNG, JPG veya WebP seç (8 MB)');
      const img = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 32000000 });
      const fmt = (await img.metadata()).format;
      if (
        !fmt ||
        !['webp', 'png', 'jpeg'].includes(fmt) ||
        file.name.toLowerCase().split('.').pop()?.replace(/^jpg$/, 'jpeg') !== fmt ||
        file.type !== 'image/' + fmt
      )
        return error('Dosya biçimi geçersiz');
      const bytes = await img
        .rotate()
        .resize({ width: 2000, height: 6000, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 88 })
        .toBuffer();
      const item = await db.media.create({
        data: { bytes: new Uint8Array(bytes), private: privatePage },
        select: { id: true },
      });
      return Response.json({ url: '/api/media/' + item.id });
    }
    if (size > 100000) return error('İstek çok büyük');
    const b = await req.json(),
      op = str.parse(b.op);
    if (op === 'login' || op === 'register') {
      if (limited('login', 16)) return error('Çok fazla deneme', 429);
      const email = z.email().max(150).parse(b.email).toLowerCase(),
        password = pass.parse(b.password);
      const user =
        op === 'register'
          ? await db.user.create({ data: { email, name: name.parse(b.name), hash: hash(password) } })
          : await db.user.findUnique({ where: { email } });
      if (!user || user.blocked || !verify(password, user.hash))
        return error('Giriş bilgilerini kontrol et', 401);
      const token = randomBytes(32).toString('hex'),
        expires = new Date(Date.now() + 2592000000);
      await db.session.create({ data: { token: digest(token), userId: user.id, expires } });
      jar.set('ym', token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: origin.startsWith('https:'),
        expires,
        path: '/',
      });
      return ok();
    }
    if (!me) return error('Giriş gerekli', 401);
    const userId = me.id;
    if (op === 'logout') {
      await db.session.deleteMany({ where: { token: digest(jar.get('ym')!.value) } });
      jar.delete('ym');
    } else if (op === 'password' || op === 'erase') {
      if (!verify(pass.parse(b.old), me.hash)) return error('Mevcut şifre yanlış');
      if (op === 'erase') {
        if (admin) return error('Yönetici hesabı silinemez');
        await db.user.delete({ where: { id: userId } });
        jar.delete('ym');
      } else
        await db.user.update({
          where: { id: userId },
          data: {
            hash: hash(pass.parse(b.password)),
            session: { deleteMany: { token: { not: digest(jar.get('ym')!.value) } } },
          },
        });
    } else if (op === 'profile') {
      await db.user.update({
        where: { id: userId },
        data: z
          .object({
            name,
            bio: z.string().max(500),
            avatar: media.or(z.literal('')),
            banner: media.or(z.literal('')),
          })
          .parse(b),
      });
    } else if (op === 'prefs') {
      const data = z
        .object({
          theme: z.enum(themes),
          accent: color,
          compact: z.boolean(),
          motion: z.boolean(),
          mode: z.enum(modes),
          fit: z.enum(fits),
          rtl: z.boolean(),
          flip: z.boolean(),
          full: z.boolean(),
          lang: z.enum(['TR', 'EN']),
          genres: z.array(str).max(100),
          muted: z.array(z.enum(kinds)),
          format: z.enum([...formats, '']),
          light: int.max(150),
          paper: color,
        })
        .parse(b);
      await db.userPreferences.upsert({ where: { userId }, create: { userId, data }, update: { data } });
    } else if (op === 'seen') {
      await db.notification.updateMany({
        where: { userId, id: int.optional().parse(b.id) },
        data: { seen: true },
      });
    } else if (op === 'collection') {
      const data = z
        .object({ name: str, description: z.string().max(500), icon: str.max(12), color })
        .parse(b);
      if (b.id) await db.collection.update({ where: { id: int.parse(b.id), userId }, data });
      else await db.collection.create({ data: { userId, ...data } });
    } else if (op === 'removeCollection' || op === 'item') {
      const collectionId = int.parse(b.id);
      await db.collection.findFirstOrThrow({ where: { id: collectionId, userId } });
      if (op === 'removeCollection') await db.collection.delete({ where: { id: collectionId, userId } });
      else {
        const pair = { collectionId, mangaId: int.parse(b.mangaId) };
        if (b.remove) await db.collectionItem.deleteMany({ where: pair });
        else await db.collectionItem.create({ data: pair });
      }
    } else if (op === 'library') {
      const ids = z.array(int).min(1).max(500).parse(b.ids);
      if (b.remove) await db.libraryEntry.deleteMany({ where: { userId, mangaId: { in: ids } } });
      else {
        const status = z.enum(shelves).parse(b.status);
        await db.$transaction(
          ids.map((mangaId) =>
            db.libraryEntry.upsert({
              where: { userId_mangaId: { userId, mangaId } },
              create: { userId, mangaId, status },
              update: { status },
            }),
          ),
        );
      }
    } else if (['progress', 'mark'].includes(op)) {
      const chapterId = int.parse(b.chapterId),
        page = int.parse(b.page);
      const chapter = await db.chapter.findFirstOrThrow({
        where: { id: chapterId, published: true },
        include: { _count: { select: { chapterPage: true } } },
      });
      const total = chapter._count.chapterPage;
      if (page > total) return error('Sayfa bulunamadı');
      const key = { userId, chapterId, page };
      if (op === 'mark') {
        if (b.remove) await db.bookmark.deleteMany({ where: key });
        else {
          const data = { title: str.parse(b.title), note: z.string().max(500).parse(b.note) };
          await db.bookmark.upsert({
            where: { userId_chapterId_page: key },
            create: { ...key, ...data },
            update: data,
          });
        }
      } else {
        const data = {
          page,
          total,
          percent: (100 * page) / total,
          scroll: z.number().min(0).max(1e8).parse(b.scroll),
        };
        const pages = z
          .array(int.max(total))
          .max(2)
          .parse(b.pages ?? [page]);
        await db.$transaction([
          db.readingProgress.upsert({
            where: { userId_chapterId: { userId, chapterId } },
            create: { userId, chapterId, mangaId: chapter.mangaId, ...data },
            update: data,
          }),
          ...pages.map((p) =>
            db.pageVisit.upsert({
              where: { userId_chapterId_page: { ...key, page: p } },
              create: { ...key, page: p },
              update: {},
            }),
          ),
        ]);
      }
    } else if (['rating', 'favorite', 'review'].includes(op)) {
      const key = { userId, mangaId: int.parse(b.mangaId) },
        where = { userId_mangaId: key };
      if (op === 'rating') {
        if (b.remove) await db.rating.deleteMany({ where: key });
        else {
          const score = int.max(10).parse(b.score);
          await db.rating.upsert({ where, create: { ...key, score }, update: { score } });
        }
      } else if (op === 'favorite') {
        if (b.remove) await db.favorite.deleteMany({ where: key });
        else await db.favorite.upsert({ where, create: key, update: {} });
      } else if (b.remove) await db.review.deleteMany({ where: key });
      else {
        const data = z
          .object({ body: z.string().trim().min(1).max(2500), spoiler: z.boolean() })
          .parse(b);
        await db.review.upsert({ where, create: { ...key, ...data }, update: data });
      }
    } else if (op === 'vote' || op === 'report') {
      const key = { reviewId: int.parse(b.id), userId };
      const review = await db.review.findUniqueOrThrow({ where: { id: key.reviewId } });
      if (review.userId === userId) return error('Kendi incelemen');
      if (op === 'report')
        await db.reviewReport.upsert({ where: { userId_reviewId: key }, create: key, update: {} });
      else if (b.remove) await db.reviewVote.deleteMany({ where: key });
      else {
        await db.reviewVote.create({ data: key });
        await notify(kinds[2], me.name + ' incelemeni faydalı buldu.', [review.userId]);
      }
    } else {
      if (!admin) return error('Yönetici yetkisi gerekli', 403);
      const id = int.optional().parse(b.id);
      switch (op) {
        case 'book': {
          const data = z
            .object({
              title: str,
              description: z.string().trim().min(1).max(3000),
              author: str,
              artist: str,
              year: int.min(1800).max(2100),
              cover: media,
              banner: media,
              format: z.enum(formats),
              status: z.enum(states),
              audience: z.enum(audiences),
              language: str.max(10),
            })
            .parse(b);
          const aliases = z
              .array(str)
              .max(20)
              .parse(b.aliases)
              .map((name) => ({ name })),
            genres = z
              .array(str)
              .min(1)
              .parse(b.genres)
              .map((name) => ({ genre: { connect: { name } } }));
          if (id)
            await db.manga.update({
              where: { id },
              data: {
                ...data,
                mangaGenre: { deleteMany: {}, create: genres },
                mangaAlternativeTitle: { deleteMany: {}, create: aliases },
              },
            });
          else {
            await db.manga.create({
              data: {
                ...data,
                mangaGenre: { create: genres },
                mangaAlternativeTitle: { create: aliases },
              },
            });
            await notify(kinds[1], data.title);
          }
          break;
        }
        case 'chapter': {
          const data = z
            .object({ mangaId: int, title: str, number: int, published: z.boolean() })
            .parse(b);
          const pages = z
            .array(z.string().regex(/^\/api\/media\/\d+$/))
            .min(1)
            .max(300)
            .parse(b.pages);
          const ids = pages.map((s) => Number(s.split('/').pop()));
          if ((await db.media.count({ where: { id: { in: ids }, private: true } })) !== ids.length)
            return error('Sayfaları yeniden yükle');
          await db.$transaction([
            db.chapter.create({
              data: {
                ...data,
                chapterPage: { create: pages.map((src, i) => ({ src, position: i + 1 })) },
              },
            }),
            db.media.updateMany({ where: { id: { in: ids } }, data: { private: !data.published } }),
          ]);
          if (data.published) await chapterNotice(data.mangaId, data.title);
          break;
        }
        case 'publish': {
          const c = await db.chapter.update({
            where: { id, published: false },
            data: { published: true },
            include: { chapterPage: true },
          });
          await db.media.updateMany({
            where: { id: { in: c.chapterPage.map((p) => Number(p.src.split('/').pop())) } },
            data: { private: false },
          });
          await chapterNotice(c.mangaId, c.title);
          break;
        }
        case 'deleteBook':
          await db.manga.delete({ where: { id } });
          break;
        case 'deleteChapter':
          await db.chapter.delete({ where: { id } });
          break;
        case 'genre':
          await db.genre.create({ data: { name: str.parse(b.name) } });
          break;
        case 'deleteGenre':
          await db.genre.delete({ where: { id } });
          break;
        case 'block':
          await db.user.update({
            where: { id, role: 'USER' },
            data: { blocked: z.boolean().parse(b.blocked), session: { deleteMany: {} } },
          });
          break;
        case 'moderate':
          if (b.remove) await db.review.delete({ where: { id } });
          else await db.reviewReport.deleteMany({ where: { reviewId: int.parse(id) } });
          break;
        case 'announce':
          await notify(kinds[3], str.parse(b.body));
          break;
        default:
          return error('Geçersiz işlem');
      }
    }
    return ok();
  } catch (e) {
    return error(
      e instanceof z.ZodError
        ? 'Alanları ve uzunlukları kontrol et'
        : e instanceof Error && 'code' in e && e.code === 'P2002'
          ? 'Bu kayıt zaten var'
          : 'İşlem başarısız. Verileri kontrol et.',
    );
  }
}
