import { Test, TestingModule } from '@nestjs/testing';
import { DatabaseModule } from './database.module';

describe('DatabaseModule', () => {
  it('provides a mock pool when MOCK_INFRA=1', async () => {
    process.env.MOCK_INFRA = '1';
    process.env.DATABASE_URL = 'postgres://mock/mock';

    const module: TestingModule = await Test.createTestingModule({
      imports: [DatabaseModule],
    }).compile();

    const pool = module.get('PG_POOL');
    expect(pool).toBeDefined();
    const result = await pool.query('SELECT NOW()');
    expect(result.rows).toHaveLength(1);
  });

  it('mock pool query resolves with now field', async () => {
    process.env.MOCK_INFRA = '1';

    const module: TestingModule = await Test.createTestingModule({
      imports: [DatabaseModule],
    }).compile();

    const pool = module.get('PG_POOL');
    const result = await pool.query('SELECT NOW()');
    expect(result.rowCount).toBe(1);
    expect(result.rows[0].now).toBeDefined();
  });
});
