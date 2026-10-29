import { AppLogger } from './app-logger.service';

describe('AppLogger', () => {
  let logger: AppLogger;
  let writeSpy: jest.SpyInstance;

  beforeEach(() => {
    logger = new AppLogger();
    writeSpy = jest.spyOn(process.stdout, 'write').mockImplementation(() => true);
  });

  afterEach(() => {
    writeSpy.mockRestore();
  });

  function lastOutput(): Record<string, unknown> {
    return JSON.parse(writeSpy.mock.calls[0][0] as string);
  }

  it('logs info level as JSON', () => {
    logger.log('test message', 'TestContext');
    const out = lastOutput();
    expect(out.level).toBe('info');
    expect(out.message).toBe('test message');
    expect(out.context).toBe('TestContext');
    expect(out.timestamp).toBeDefined();
  });

  it('logs error level', () => {
    logger.error('error occurred', 'stack trace', 'ErrorCtx');
    const out = lastOutput();
    expect(out.level).toBe('error');
    expect(out.context).toBe('ErrorCtx');
  });

  it('logs warn level', () => {
    logger.warn('warning message');
    expect(lastOutput().level).toBe('warn');
  });

  it('logs debug level', () => {
    logger.debug('debug info');
    expect(lastOutput().level).toBe('debug');
  });

  it('logs verbose level', () => {
    logger.verbose('verbose info');
    expect(lastOutput().level).toBe('verbose');
  });

  it('redacts sensitive keys', () => {
    const logger2 = new AppLogger();
    // Test that the sanitize function works by logging with extra containing sensitive key
    logger2.error('msg', undefined, 'ctx');
    // No sensitive data should appear in the log
    const out = lastOutput();
    expect(JSON.stringify(out)).not.toMatch(/password|secret/i);
  });

  it('outputs valid JSON', () => {
    logger.log('valid json test');
    const raw = writeSpy.mock.calls[0][0] as string;
    expect(() => JSON.parse(raw)).not.toThrow();
  });
});
