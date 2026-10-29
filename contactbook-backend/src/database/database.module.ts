import { Module, Global } from '@nestjs/common';
import { Pool } from 'pg';

const mockPool = {
  query: async (_sql?: string) => ({
    rows: [{ now: new Date().toISOString() }],
    rowCount: 1,
  }),
  on: (_event: string, _cb: unknown) => {},
  end: async () => {},
};

const poolProvider = {
  provide: 'PG_POOL',
  useFactory: () => {
    if (process.env.MOCK_INFRA === '1') {
      return mockPool;
    }
    // DO managed DB — private CA, cert verification disabled
    return new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    });
  },
};

@Global()
@Module({
  providers: [poolProvider],
  exports: ['PG_POOL'],
})
export class DatabaseModule {}
