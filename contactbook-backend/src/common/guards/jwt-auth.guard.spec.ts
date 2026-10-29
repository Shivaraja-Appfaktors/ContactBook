import { JwtAuthGuard } from './jwt-auth.guard';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

process.env.JWT_SECRET = 'test-secret-long-enough-for-tests';
process.env.JWT_ISSUER = 'test-issuer';
process.env.JWT_AUDIENCE = 'test-audience';

function makeContext(
  headers: Record<string, string>,
  url = '/protected',
): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({ headers, url }),
    }),
  } as unknown as ExecutionContext;
}

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let reflector: Reflector;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new JwtAuthGuard(reflector);
  });

  it('allows public routes marked with @Public()', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(true);
    expect(guard.canActivate(makeContext({}))).toBe(true);
  });

  it('allows swagger docs path without token', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    const ctx = makeContext({}, '/api/docs');
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('rejects protected routes with no token', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    expect(() => guard.canActivate(makeContext({}))).toThrow(UnauthorizedException);
  });

  it('rejects invalid tokens', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    const ctx = makeContext({ authorization: 'Bearer invalid.token.here' });
    expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
  });

  it('accepts valid JWT tokens', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    const token = jwt.sign({ sub: 'user-1' }, process.env.JWT_SECRET!, {
      issuer: process.env.JWT_ISSUER,
      audience: process.env.JWT_AUDIENCE,
    });
    const ctx = makeContext({ authorization: `Bearer ${token}` });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('rejects tokens signed with wrong secret', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    const token = jwt.sign({ sub: 'user-1' }, 'wrong-secret', {
      issuer: process.env.JWT_ISSUER,
      audience: process.env.JWT_AUDIENCE,
    });
    const ctx = makeContext({ authorization: `Bearer ${token}` });
    expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
  });

  it('rejects tokens with malformed Bearer header', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    const ctx = makeContext({ authorization: 'Basic dXNlcjpwYXNz' });
    expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
  });
});
