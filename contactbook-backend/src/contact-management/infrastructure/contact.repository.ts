import { Injectable, Inject } from '@nestjs/common';

@Injectable()
export class ContactRepository {
  constructor(@Inject('PG_POOL') private readonly pool: unknown) {}

  // Repository placeholder — feature implementations are requirement-level work
}
