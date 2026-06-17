import { PrismaClient } from '@prisma/client'
import { statSync } from 'fs'
import { join } from 'path'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
  prismaClientMtime?: number
}

// Detect when @prisma/client has been regenerated (e.g. after a schema change)
// by comparing the modification time of the generated client's index.js.
// If it changed, invalidate the cached instance so the new client is used.
// This is important in dev mode where HMR keeps `globalThis` alive across reloads.
function getClientMtime(): number {
  try {
    const clientPath = join(process.cwd(), 'node_modules', '.prisma', 'client', 'index.js')
    return statSync(clientPath).mtimeMs
  } catch {
    return 0
  }
}

const currentMtime = getClientMtime();
const cachedMtime = globalForPrisma.prismaClientMtime;
const cachedClient = globalForPrisma.prisma;
// Invalidate the cache if:
//  - no client is cached yet, OR
//  - the mtime marker is missing (cached by an older version of db.ts), OR
//  - the mtime changed (client was regenerated)
const isStaleCache =
  !cachedClient || cachedMtime === undefined || cachedMtime !== currentMtime;

export const db = isStaleCache
  ? new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    })
  : cachedClient!;

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db;
  globalForPrisma.prismaClientMtime = currentMtime;
}