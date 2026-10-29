import { RequestIdInterceptor } from './request-id.interceptor';
import { ExecutionContext, CallHandler } from '@nestjs/common';
import { of } from 'rxjs';

function makeContext(
  headers: Record<string, string> = {},
): { ctx: ExecutionContext; response: { setHeader: jest.Mock } } {
  const response = { setHeader: jest.fn() };
  const ctx = {
    switchToHttp: () => ({
      getRequest: () => ({ headers }),
      getResponse: () => response,
    }),
  } as unknown as ExecutionContext;
  return { ctx, response };
}

describe('RequestIdInterceptor', () => {
  let interceptor: RequestIdInterceptor;

  beforeEach(() => {
    interceptor = new RequestIdInterceptor();
  });

  it('generates a request id when x-request-id header is absent', (done) => {
    const { ctx, response } = makeContext();
    const next: CallHandler = { handle: () => of({}) };

    interceptor.intercept(ctx, next).subscribe(() => {
      expect(response.setHeader).toHaveBeenCalledWith(
        'X-Request-Id',
        expect.any(String),
      );
      done();
    });
  });

  it('uses the x-request-id header value when provided', (done) => {
    const { ctx, response } = makeContext({ 'x-request-id': 'my-fixed-id' });
    const next: CallHandler = { handle: () => of({}) };

    interceptor.intercept(ctx, next).subscribe(() => {
      expect(response.setHeader).toHaveBeenCalledWith('X-Request-Id', 'my-fixed-id');
      done();
    });
  });

  it('passes through the response unchanged', (done) => {
    const { ctx } = makeContext();
    const payload = { data: 'test' };
    const next: CallHandler = { handle: () => of(payload) };

    interceptor.intercept(ctx, next).subscribe((result) => {
      expect(result).toEqual(payload);
      done();
    });
  });
});
