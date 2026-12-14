import { PrismaClient } from '@prisma/client';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
const shared = globalThis as typeof globalThis & { yDb?: PrismaClient };
export const db = (shared.yDb ??= new PrismaClient());
export function hash(pass: string, salt = randomBytes(16).toString('hex')) {
  return salt + ':' + scryptSync(pass, salt, 64, { N: 32768, maxmem: 67108864 }).toString('hex');
}
export function verify(pass: string, saved: string) {
  return timingSafeEqual(Buffer.from(hash(pass, saved.split(':')[0])), Buffer.from(saved));
}
export const digest = (token: string) => createHash('sha256').update(token).digest('hex');
