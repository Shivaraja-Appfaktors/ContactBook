import { Test, TestingModule } from '@nestjs/testing';
import { ServiceUnavailableException } from '@nestjs/common';
import { HealthController } from './health.controller';

const mockPool = {
  query: jest.fn(),
};

describe('HealthController', () => {
  let controller: HealthController;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: 'PG_POOL', useValue: mockPool }],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it('returns ok when database responds', async () => {
    mockPool.query.mockResolvedValueOnce({ rows: [{ now: new Date() }] });
    const result = await controller.health();
    expect(result.status).toBe('ok');
    expect(result.timestamp).toBeDefined();
    expect(mockPool.query).toHaveBeenCalledWith('SELECT NOW()');
  });

  it('throws ServiceUnavailableException when database fails', async () => {
    mockPool.query.mockRejectedValueOnce(new Error('Connection refused'));
    await expect(controller.health()).rejects.toThrow(ServiceUnavailableException);
  });

  it('timestamp is an ISO string', async () => {
    mockPool.query.mockResolvedValueOnce({ rows: [{ now: new Date() }] });
    const result = await controller.health();
    expect(() => new Date(result.timestamp)).not.toThrow();
  });
});
