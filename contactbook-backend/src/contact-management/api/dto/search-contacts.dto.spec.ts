import 'reflect-metadata';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { SearchContactsDto } from './search-contacts.dto';

async function validateDto(plain: Record<string, unknown>): Promise<string[]> {
  const dto = plainToInstance(SearchContactsDto, plain);
  const errors = await validate(dto);
  return errors.flatMap((e) => Object.values(e.constraints ?? {}));
}

describe('SearchContactsDto', () => {
  it('accepts an empty object — all fields are optional', async () => {
    expect(await validateDto({})).toHaveLength(0);
  });

  it('accepts a plain query string', async () => {
    expect(await validateDto({ query: 'alice' })).toHaveLength(0);
  });

  it.each(['name', 'email', 'phone'])('accepts allowed sort field "%s"', async (sort) => {
    expect(await validateDto({ sort })).toHaveLength(0);
  });

  it('rejects a sort field outside the allowed list', async () => {
    const errs = await validateDto({ sort: 'address' });
    expect(errs.some((e) => e.includes('sortFieldAllowed'))).toBe(true);
  });

  it('rejects an empty-string sort field', async () => {
    const errs = await validateDto({ sort: '' });
    expect(errs.length).toBeGreaterThan(0);
  });

  it('accepts a well-formed UUID v4 for groupId', async () => {
    expect(
      await validateDto({ groupId: 'a1b2c3d4-e5f6-4a7b-8c9d-e0f1a2b3c4d5' }),
    ).toHaveLength(0);
  });

  it('rejects a malformed groupId and surfaces groupIdValidWhenProvided message', async () => {
    const errs = await validateDto({ groupId: 'not-a-uuid' });
    expect(errs.some((e) => e.includes('groupIdValidWhenProvided'))).toBe(true);
  });

  it('rejects a non-string groupId', async () => {
    const errs = await validateDto({ groupId: 12345 });
    expect(errs.length).toBeGreaterThan(0);
  });

  it('accepts all three fields together when valid', async () => {
    expect(
      await validateDto({
        query: 'anna',
        groupId: 'a1b2c3d4-e5f6-4a7b-8c9d-e0f1a2b3c4d5',
        sort: 'name',
      }),
    ).toHaveLength(0);
  });
});
