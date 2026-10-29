import {
  Controller,
  Get,
  Inject,
  ServiceUnavailableException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('health')
@Controller()
export class HealthController {
  constructor(@Inject('PG_POOL') private readonly pool: { query: (sql: string) => Promise<unknown> }) {}

  @Public()
  @Get('health')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Health check — verifies database connectivity' })
  @ApiResponse({ status: 200, description: 'Service is healthy' })
  @ApiResponse({ status: 503, description: 'Database unreachable' })
  async health(): Promise<{ status: string; timestamp: string }> {
    try {
      await this.pool.query('SELECT NOW()');
      return { status: 'ok', timestamp: new Date().toISOString() };
    } catch {
      throw new ServiceUnavailableException('Database unreachable');
    }
  }
}
