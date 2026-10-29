import { AfterAll, Given, Then, When } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import { spawn, ChildProcess } from 'node:child_process';
import { resolve } from 'node:path';

const SERVICE_DIR = resolve(process.cwd());
const PORT = 47138;
const BASE_URL = `http://localhost:${PORT}`;

let serverProcess: ChildProcess | null = null;
let lastResponse: { status: number; body: unknown } | null = null;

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

AfterAll(function () {
  if (serverProcess) {
    serverProcess.kill('SIGTERM');
    serverProcess = null;
  }
});

// ── Given steps ──────────────────────────────────────────────────────────────

Given('the search backend is running with MOCK_INFRA enabled', async function () {
  await ensureServerRunning();
});

Given('contacts named {string} and {string} exist', async function (name1: string, name2: string) {
  for (const name of [name1, name2]) {
    const res = await fetch(`${BASE_URL}/contacts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    assert.equal(res.status, 201, `Expected 201 creating contact "${name}", got ${res.status}`);
  }
});

// ── When steps ────────────────────────────────────────────────────────────────

When(/^GET \/contacts is called with query "([^"]+)"$/, async function (query: string) {
  const res = await fetch(`${BASE_URL}/contacts?query=${encodeURIComponent(query)}`);
  const body = await res.json().catch(() => ({}));
  lastResponse = { status: res.status, body };
});

When(/^GET \/contacts is called with sort "([^"]+)"$/, async function (sort: string) {
  const res = await fetch(`${BASE_URL}/contacts?sort=${encodeURIComponent(sort)}`);
  const body = await res.json().catch(() => ({}));
  lastResponse = { status: res.status, body };
});

When(/^GET \/contacts is called with groupId "([^"]+)"$/, async function (groupId: string) {
  const res = await fetch(`${BASE_URL}/contacts?groupId=${encodeURIComponent(groupId)}`);
  const body = await res.json().catch(() => ({}));
  lastResponse = { status: res.status, body };
});

// ── Then steps ────────────────────────────────────────────────────────────────

Then('the search response status is {int}', function (expectedStatus: number) {
  assert.equal(
    lastResponse?.status,
    expectedStatus,
    `Expected status ${expectedStatus}, got ${lastResponse?.status}. Body: ${JSON.stringify(lastResponse?.body)}`,
  );
});

Then('the search results contain exactly {int} contact', function (count: number) {
  const body = lastResponse?.body as unknown[];
  assert.ok(Array.isArray(body), `Expected array body, got: ${JSON.stringify(body)}`);
  assert.equal(body.length, count, `Expected ${count} result(s), got ${body.length}`);
});

Then('the first result name is {string}', function (expectedName: string) {
  const body = lastResponse?.body as { name?: string }[];
  assert.ok(Array.isArray(body) && body.length > 0, 'Expected non-empty array body');
  assert.equal(body[0].name, expectedName, `Expected first result name "${expectedName}", got "${body[0].name}"`);
});
