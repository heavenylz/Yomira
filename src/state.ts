import { db, digest } from './db';
import { cookies } from 'next/headers';
import { defaults, type Preferences } from './shared';
export async function current() {
  const token = (await cookies()).get('ym')?.value;
  if (!token) return null;
  const s = await db.session.findUnique({ where: { token: digest(token) }, include: { user: true } });
  return s && s.expires > new Date() && !s.user.blocked ? s.user : null;
}
export async function snapshot() {
  const me = await current(),
    admin = me?.role === 'ADMIN',
    userId = me?.id ?? -1;
  const [account, catalog, genres, users, weekly] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        role: true,
        email: true,
        name: true,
        bio: true,
        avatar: true,
        banner: true,
        userPreferences: true,
        libraryEntry: true,
        favorite: true,
        bookmark: true,
        readingProgress: { orderBy: { updated: 'desc' } },
        collection: { include: { collectionItem: true } },
        notification: { orderBy: { id: 'desc' } },
        pageVisit: { select: { chapterId: true, page: true, created: true } },
      },
    }),
    db.manga.findMany({
      orderBy: { id: 'asc' },
      include: {
        chapter: {
          where: admin ? {} : { published: true },
          orderBy: { number: 'asc' },
          include: { chapterPage: { orderBy: { position: 'asc' } } },
        },
        mangaAlternativeTitle: true,
        mangaGenre: { include: { genre: true } },
        rating: { select: { score: true, userId: true } },
        _count: { select: { readingProgress: true } },
        review: {
          include: {
            user: { select: { name: true } },
            reviewReport: admin,
            reviewVote: { select: { userId: true } },
          },
        },
      },
    }),
    db.genre.findMany(),
    admin ? db.user.findMany({ select: { id: true, name: true, blocked: true, role: true } }) : [],
    db.readingProgress.groupBy({
      by: ['mangaId'],
      where: { updated: { gte: new Date(Date.now() - 604800000) } },
      _count: true,
    }),
  ]);
  const books = catalog.map(
    ({ mangaAlternativeTitle, mangaGenre, rating, chapter, _count, review, ...book }) => ({
      ...book,
      aliases: mangaAlternativeTitle.map((t) => t.name),
      genres: mangaGenre.map((t) => t.genre.name),
      rating: rating.map((r) => r.score),
      mine: rating.find((r) => r.userId === userId)?.score || 0,
      score: rating.reduce((s, r) => s + r.score, 0) / (rating.length || 1),
      views: _count.readingProgress,
      week: weekly.find((w) => w.mangaId === book.id)?._count || 0,
      chapters: chapter.filter((c) => c.published),
      drafts: chapter.filter((c) => !c.published),
      reviews: review.map(({ reviewReport, reviewVote, ...r }) => ({
        ...r,
        votes: reviewVote.length,
        voted: reviewVote.some((v) => v.userId === userId),
        reports: reviewReport?.length || 0,
      })),
    }),
  );
  return {
    account,
    books,
    users,
    genres,
    preferences: { ...defaults, ...(account?.userPreferences?.data as Partial<Preferences>) },
  };
}
type Serialized<T> = T extends Date
  ? string
  : T extends object
    ? { [K in keyof T]: Serialized<T[K]> }
    : T;
export type Data = Serialized<Awaited<ReturnType<typeof snapshot>>>;
export type Book = Data['books'][number];
