import { AfterAll, Given, Then, When } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import { spawn, ChildProcess } from 'node:child_process';
import { resolve } from 'node:path';

const SERVICE_DIR = resolve(process.cwd());
const PORT = 47137;
const BASE_URL = `http://localhost:${PORT}`;
const UNKNOWN_ID = '00000000-0000-0000-0000-000000000000';

let serverProcess: ChildProcess | null = null;
let lastResponse: { status: number; body: unknown } | null = null;
let lastCreatedContactId: string | null = null;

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

async function ensureServerRunning(): Promise<void> {
  if (serverProcess) return;
  return new Promise((resolve, reject) => {
    serverProcess = spawn('node', ['dist/main.js'], {
      cwd: SERVICE_DIR,
      env: { ...process.env, ...BASE_ENV, PORT: String(PORT) },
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

function stopContactsServer(): void {
  if (serverProcess) {
    serverProcess.kill('SIGTERM');
    serverProcess = null;
  }
}

AfterAll(function () {
  stopContactsServer();
});

// ── Given steps ──────────────────────────────────────────────────────────────

Given('the contacts backend is running with MOCK_INFRA enabled', async function () {
  await ensureServerRunning();
});

Given('a contact named {string} has been created', async function (name: string) {
  const res = await fetch(`${BASE_URL}/contacts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  const body = (await res.json()) as { id: string };
  assert.equal(res.status, 201, `Expected 201 creating contact, got ${res.status}`);
  lastCreatedContactId = body.id;
});

// ── When steps ────────────────────────────────────────────────────────────────

// Note: step matchers with "/" must use regex — see cucumber.yaml comments
When(
  /^POST \/contacts is called with name "([^"]+)" email "([^"]+)" phone "([^"]+)"$/,
  async function (name: string, email: string, phone: string) {
    const res = await fetch(`${BASE_URL}/contacts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, phone }),
    });
    const body = await res.json().catch(() => ({}));
    lastResponse = { status: res.status, body };
    if (res.status === 201) {
      lastCreatedContactId = (body as { id: string }).id;
    }
  },
);

When(/^POST \/contacts is called with an empty name$/, async function () {
  const res = await fetch(`${BASE_URL}/contacts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: '' }),
  });
  const body = await res.json().catch(() => ({}));
  lastResponse = { status: res.status, body };
});

When(/^GET \/contacts by the created contactId$/, async function () {
  assert.ok(lastCreatedContactId, 'No contactId from previous step');
  const res = await fetch(`${BASE_URL}/contacts/${lastCreatedContactId}`);
  const body = await res.json().catch(() => ({}));
  lastResponse = { status: res.status, body };
});

When(/^GET \/contacts by an unknown id$/, async function () {
  const res = await fetch(`${BASE_URL}/contacts/${UNKNOWN_ID}`);
  const body = await res.json().catch(() => ({}));
  lastResponse = { status: res.status, body };
});

When(/^DELETE \/contacts by the created contactId$/, async function () {
  assert.ok(lastCreatedContactId, 'No contactId from previous step');
  const res = await fetch(`${BASE_URL}/contacts/${lastCreatedContactId}`, {
    method: 'DELETE',
  });
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  lastResponse = { status: res.status, body };
});

// ── Then steps ────────────────────────────────────────────────────────────────

Then('the contacts response status is {int}', function (expectedStatus: number) {
  assert.equal(
    lastResponse?.status,
    expectedStatus,
    `Expected status ${expectedStatus}, got ${lastResponse?.status}. Body: ${JSON.stringify(lastResponse?.body)}`,
  );
});

Then('the response body contains a contactId', function () {
  const body = lastResponse?.body as { id?: string };
  assert.ok(body?.id, `Expected body to have an id, got: ${JSON.stringify(body)}`);
});

Then('the response body contains name {string}', function (expectedName: string) {
  const body = lastResponse?.body as { name?: string };
  assert.equal(body?.name, expectedName, `Expected name "${expectedName}", got "${body?.name}"`);
});
