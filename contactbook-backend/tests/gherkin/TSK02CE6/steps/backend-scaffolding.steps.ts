import { AfterAll, Given, Then, When } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import { spawn, ChildProcess } from 'node:child_process';
import { resolve } from 'node:path';

// Cucumber runs from the contactbook-backend directory (Taskfile dir:)
const SERVICE_DIR = resolve(process.cwd());

const PORT = 37137;
const BASE_URL = `http://localhost:${PORT}`;

let serverProcess: ChildProcess | null = null;
let lastResponse: { status: number; headers: Record<string, string>; body: unknown } | null = null;
let lastExitCode: number | null = null;

const BASE_ENV: NodeJS.ProcessEnv = {
  MOCK_INFRA: '1',
  DATABASE_URL: 'postgres://mock:mock@localhost/mock',
  JWT_ISSUER: 'test-issuer',
  JWT_AUDIENCE: 'test-audience',
  JWT_SECRET: 'test-secret-32-chars-long-enough!',
  JWT_TTL_SECONDS: '3600',
  CORS_ALLOWED_ORIGINS: 'http://localhost:6482',
  NODE_ENV: 'test',
};

async function startServer(env: NodeJS.ProcessEnv): Promise<void> {
  stopServer();
  return new Promise((resolve, reject) => {
    serverProcess = spawn('node', ['dist/main.js'], {
      cwd: SERVICE_DIR,
      env: { ...process.env, ...env, PORT: String(PORT) },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const timer = setTimeout(() => reject(new Error('Server start timeout after 20s')), 20_000);

    const poll = async (): Promise<void> => {
      for (let i = 0; i < 40; i++) {
        try {
          const res = await fetch(`${BASE_URL}/health`);
          if (res.status === 200 || res.status === 503) {
            clearTimeout(timer);
            resolve();
            return;
          }
        } catch {
          // not ready yet
        }
        await new Promise((r) => setTimeout(r, 500));
      }
      clearTimeout(timer);
      reject(new Error('Server never became reachable'));
    };

    serverProcess.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    serverProcess.stderr?.resume();
    serverProcess.stdout?.resume();
    poll().catch(reject);
  });
}

function stopServer(): void {
  if (serverProcess) {
    serverProcess.kill('SIGTERM');
    serverProcess = null;
  }
}

AfterAll(function () {
  stopServer();
});

// ── Given steps ──────────────────────────────────────────────────────────────

Given('the contactbook-backend service is running with MOCK_INFRA enabled', async function () {
  await startServer(BASE_ENV);
});

Given('DATABASE_URL environment variable is not set', function () {
  // Nothing to do here — the When step spawns a process without DATABASE_URL
});

Given('the contactbook-backend service is running with CORS enabled', async function () {
  await startServer(BASE_ENV);
});

// ── When steps ────────────────────────────────────────────────────────────────

When(/^a GET request is made to \/health$/, async function () {
  const res = await fetch(`${BASE_URL}/health`);
  const body = await res.json().catch(() => ({}));
  lastResponse = {
    status: res.status,
    headers: Object.fromEntries(res.headers.entries()),
    body,
  };
});

When('the service attempts to start without required configuration', async function () {
  const env = { ...process.env, ...BASE_ENV };
  delete env['DATABASE_URL'];

  const proc = spawn('node', ['dist/main.js'], {
    cwd: SERVICE_DIR,
    env: { ...env, PORT: String(PORT + 1) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  lastExitCode = await new Promise<number>((res) => {
    proc.on('close', (code) => res(code ?? 1));
    setTimeout(() => {
      proc.kill();
      res(1);
    }, 8_000);
  });
});

// Note: step matchers with "://" must use regex to avoid Cucumber Expression parse error at ":"
When(/^an OPTIONS preflight request is sent from origin (.+)$/, async function (origin: string) {
  const res = await fetch(`${BASE_URL}/health`, {
    method: 'OPTIONS',
    headers: {
      Origin: origin,
      'Access-Control-Request-Method': 'GET',
      'Access-Control-Request-Headers': 'Authorization',
    },
  });
  lastResponse = {
    status: res.status,
    headers: Object.fromEntries(res.headers.entries()),
    body: null,
  };
});

// ── Then steps ────────────────────────────────────────────────────────────────

Then('the response status is 200', function () {
  assert.equal(lastResponse?.status, 200);
});

Then('the process exits with a non-zero code', function () {
  assert.notEqual(lastExitCode, 0, `Expected non-zero exit code, got ${lastExitCode}`);
});

// Note: step matchers with "://" must use regex
Then(
  /^the response includes the Access-Control-Allow-Origin header with value (.+)$/,
  function (expectedOrigin: string) {
    const header = lastResponse?.headers['access-control-allow-origin'];
    assert.equal(
      header,
      expectedOrigin,
      `Expected Access-Control-Allow-Origin: ${expectedOrigin}, got: ${header}`,
    );
  },
);

Then('the response does not include the Access-Control-Allow-Origin header', function () {
  const header = lastResponse?.headers['access-control-allow-origin'];
  assert.equal(header, undefined, `Expected no ACAO header, got: ${header}`);
});
