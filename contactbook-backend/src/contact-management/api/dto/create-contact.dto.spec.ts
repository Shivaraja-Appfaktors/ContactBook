import 'reflect-metadata';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CreateContactDto } from './create-contact.dto';

async function validateDto(plain: object): Promise<string[]> {
  const dto = plainToInstance(CreateContactDto, plain);
  const errors = await validate(dto);
  return errors.flatMap((e) => Object.values(e.constraints ?? {}));
}

describe('CreateContactDto', () => {
  it('passes with valid name, email and phone', async () => {
    const errors = await validateDto({
      name: 'Alice',
      email: 'alice@example.com',
      phone: '+1234567890',
    });
    expect(errors).toHaveLength(0);
  });

  it('fails when name is missing', async () => {
    const errors = await validateDto({ email: 'alice@example.com' });
    expect(errors.some((e) => e.includes('nameRequired'))).toBe(true);
  });

  it('fails when name is empty string', async () => {
    const errors = await validateDto({ name: '' });
    expect(errors.some((e) => e.includes('nameRequired'))).toBe(true);
  });

  it('fails when email is malformed', async () => {
    const errors = await validateDto({ name: 'Bob', email: 'not-an-email' });
    expect(errors.some((e) => e.includes('emailFormatValid'))).toBe(true);
  });

  it('fails when phone is malformed', async () => {
    const errors = await validateDto({ name: 'Bob', phone: 'abc' });
    expect(errors.some((e) => e.includes('phoneFormatValid'))).toBe(true);
  });

  it('passes without optional fields', async () => {
    const errors = await validateDto({ name: 'Bob' });
    expect(errors).toHaveLength(0);
  });
});
