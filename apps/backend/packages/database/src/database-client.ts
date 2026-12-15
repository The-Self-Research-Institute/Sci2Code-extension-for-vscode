export const DATABASE_PROVIDERS = ['postgresql', 'sqlite'] as const;
export type DatabaseProvider = (typeof DATABASE_PROVIDERS)[number];

export interface DatabaseOptions {
  readonly provider: DatabaseProvider;
  /** postgresql://… for PostgreSQL, file:… for SQLite. */
  readonly url: string;
}

/**
 * Provider-neutral handle used by backend infrastructure. Repositories for future modules will
 * be added to this package rather than exposing Prisma clients throughout the backend.
 */
export interface DatabaseClient {
  readonly provider: DatabaseProvider;
  /** Executes a trivial query; rejects when the database is unreachable. */
  ping(): Promise<void>;
  disconnect(): Promise<void>;
}

/**
 * Creates a client for the configured provider. Prisma connects lazily on the first query, so
 * creating a client never blocks application start-up. Provider modules are loaded on demand so
 * that, for example, the SQLite native driver is never loaded by a PostgreSQL deployment.
 */
export async function createDatabaseClient(options: DatabaseOptions): Promise<DatabaseClient> {
  switch (options.provider) {
    case 'postgresql': {
      const [{ PrismaClient }, { PrismaPg }] = await Promise.all([
        import('./generated/postgresql/client.js'),
        import('@prisma/adapter-pg'),
      ]);
      const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: options.url }) });
      return {
        provider: 'postgresql',
        ping: async () => {
          await prisma.$queryRaw`SELECT 1`;
        },
        disconnect: () => prisma.$disconnect(),
      };
    }
    case 'sqlite': {
      const [{ PrismaClient }, { PrismaBetterSqlite3 }] = await Promise.all([
        import('./generated/sqlite/client.js'),
        import('@prisma/adapter-better-sqlite3'),
      ]);
      const prisma = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: options.url }) });
      return {
        provider: 'sqlite',
        ping: async () => {
          await prisma.$queryRaw`SELECT 1`;
        },
        disconnect: () => prisma.$disconnect(),
      };
    }
  }
}
