import { db } from '../../../../db';
import { current } from '../../../../state';
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) return new Response(null, { status: 404 });
  const file = await db.media.findUnique({ where: { id } });
  if (!file || (file.private && (await current())?.role !== 'ADMIN'))
    return new Response(null, { status: 404 });
  return new Response(new Uint8Array(file.bytes), {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': file.private ? 'no-store' : 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
