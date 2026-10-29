import { AllExceptionsFilter } from './http-exception.filter';
import { HttpException, HttpStatus, ArgumentsHost } from '@nestjs/common';

describe('AllExceptionsFilter', () => {
  let filter: AllExceptionsFilter;

  const mockJson = jest.fn();
  const mockStatus = jest.fn().mockReturnThis();
  const mockResponse = { status: mockStatus, json: mockJson };
  const mockRequest = { url: '/test' };
  const mockHost = {
    switchToHttp: () => ({
      getResponse: () => mockResponse,
      getRequest: () => mockRequest,
    }),
  } as unknown as ArgumentsHost;

  beforeEach(() => {
    filter = new AllExceptionsFilter();
    mockStatus.mockClear();
    mockJson.mockClear();
  });

  it('handles HttpException with correct status', () => {
    filter.catch(new HttpException('Bad Request', HttpStatus.BAD_REQUEST), mockHost);
    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(mockJson).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: HttpStatus.BAD_REQUEST }),
    );
  });

  it('handles unknown errors as 500', () => {
    filter.catch(new Error('Unexpected'), mockHost);
    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
  });

  it('returns message as array for string error', () => {
    filter.catch(new HttpException('Not Found', HttpStatus.NOT_FOUND), mockHost);
    const payload = mockJson.mock.calls[0][0];
    expect(Array.isArray(payload.message)).toBe(true);
  });

  it('preserves array messages from validation errors', () => {
    filter.catch(
      new HttpException(
        { message: ['name must not be empty', 'email must be valid'] },
        HttpStatus.BAD_REQUEST,
      ),
      mockHost,
    );
    const payload = mockJson.mock.calls[0][0];
    expect(payload.message).toHaveLength(2);
  });

  it('includes timestamp and path in response', () => {
    filter.catch(new HttpException('Error', HttpStatus.BAD_REQUEST), mockHost);
    const payload = mockJson.mock.calls[0][0];
    expect(payload.timestamp).toBeDefined();
    expect(payload.path).toBe('/test');
  });
});
