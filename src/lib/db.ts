import { existsSync } from 'fs'
import { PrismaClient } from '@prisma/client'
import path from 'path'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function getPrismaDirectory(): string {
  const currentDirectory = process.cwd()
  if (
    path.basename(currentDirectory) === 'standalone' &&
    path.basename(path.dirname(currentDirectory)) === '.next'
  ) {
    const sourcePrismaDirectory = path.resolve(currentDirectory, '..', '..', 'prisma')
    if (existsSync(path.join(sourcePrismaDirectory, 'schema.prisma'))) return sourcePrismaDirectory
  }

  let directory = currentDirectory
  while (true) {
    const prismaDirectory = path.join(directory, 'prisma')
    if (existsSync(path.join(prismaDirectory, 'schema.prisma'))) return prismaDirectory

    const parent = path.dirname(directory)
    if (parent === directory) return path.join(process.cwd(), 'prisma')
    directory = parent
  }
}

function resolveDatabaseUrl(databaseUrl: string | undefined): string | undefined {
  if (!databaseUrl?.startsWith('file:')) return databaseUrl

  const fileAndQuery = databaseUrl.slice('file:'.length)
  const queryIndex = fileAndQuery.indexOf('?')
  const filePath = queryIndex < 0 ? fileAndQuery : fileAndQuery.slice(0, queryIndex)
  const query = queryIndex < 0 ? '' : fileAndQuery.slice(queryIndex)

  const absolutePath = path.isAbsolute(filePath)
    ? filePath
    : path.resolve(getPrismaDirectory(), filePath)
  return `file:${absolutePath.replace(/\\/g, '/')}${query}`
}

function createPrismaClient(): PrismaClient {
  const databaseUrl = resolveDatabaseUrl(process.env.DATABASE_URL)
  return databaseUrl
    ? new PrismaClient({
        datasources: { db: { url: databaseUrl } },
        log: ['warn', 'error'],
      })
    : new PrismaClient({ log: ['warn', 'error'] })
}

export const db = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
