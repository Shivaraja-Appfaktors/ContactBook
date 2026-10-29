import { AfterAll, Given, Then, When } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import { spawn, ChildProcess } from 'node:child_process';
import { resolve } from 'node:path';

const SERVICE_DIR = resolve(process.cwd());
const PORT = 57138;
const BASE_URL = `http://localhost:${PORT}`;

let serverProcess: ChildProcess | null = null;
let lastResponse: { status: number; body: unknown } | null = null;
let lastGroupId: string | null = null;
let lastContactId: string | null = null;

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

// ── Given steps ───────────────────────────────────────────────────────────────

Given('the group backend is running with MOCK_INFRA enabled', async function () {
  await ensureServerRunning();
});

Given('a group named {string} already exists', async function (name: string) {
  const res = await fetch(`${BASE_URL}/groups`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  assert.equal(res.status, 201, `Expected 201 creating group "${name}", got ${res.status}`);
  const body = (await res.json()) as { id: string };
  lastGroupId = body.id;
});

Given(
  'a group named {string} is created and a contact named {string} is created',
  async function (groupName: string, contactName: string) {
    const gRes = await fetch(`${BASE_URL}/groups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: groupName }),
    });
    assert.equal(gRes.status, 201, `Expected 201 creating group "${groupName}", got ${gRes.status}`);
    const gBody = (await gRes.json()) as { id: string };
    lastGroupId = gBody.id;

    const cRes = await fetch(`${BASE_URL}/contacts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: contactName }),
    });
    assert.equal(cRes.status, 201, `Expected 201 creating contact "${contactName}", got ${cRes.status}`);
    const cBody = (await cRes.json()) as { id: string };
    lastContactId = cBody.id;
  },
);

// ── When steps ────────────────────────────────────────────────────────────────

// Regex required: "/" in the pattern breaks Cucumber Expression parser — see cucumber.yaml
When(/^POST \/groups is called with name "([^"]+)"$/, async function (name: string) {
  const res = await fetch(`${BASE_URL}/groups`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  const body = await res.json().catch(() => ({}));
  lastResponse = { status: res.status, body };
});

When('PUT to assign the contact to the group is invoked', async function () {
  assert.ok(lastContactId, 'lastContactId must be set');
  assert.ok(lastGroupId, 'lastGroupId must be set');
  const res = await fetch(`${BASE_URL}/contacts/${lastContactId}/groups/${lastGroupId}`, {
    method: 'PUT',
  });
  lastResponse = { status: res.status, body: null };
});

When('PUT to assign the contact to the group is invoked again', async function () {
  assert.ok(lastContactId, 'lastContactId must be set');
  assert.ok(lastGroupId, 'lastGroupId must be set');
  const res = await fetch(`${BASE_URL}/contacts/${lastContactId}/groups/${lastGroupId}`, {
    method: 'PUT',
  });
  lastResponse = { status: res.status, body: null };
});

// Regex required: "/" in the pattern breaks Cucumber Expression parser — see cucumber.yaml
When(/^GET \/groups is called$/, async function () {
  const res = await fetch(`${BASE_URL}/groups`);
  const body = await res.json().catch(() => ([]));
  lastResponse = { status: res.status, body };
});

// ── Then steps ────────────────────────────────────────────────────────────────

Then('the group response status is {int}', function (expectedStatus: number) {
  assert.equal(
    lastResponse?.status,
    expectedStatus,
    `Expected status ${expectedStatus}, got ${lastResponse?.status}. Body: ${JSON.stringify(lastResponse?.body)}`,
  );
});

Then('the group response body contains name {string}', function (expectedName: string) {
  const body = lastResponse?.body as { name?: string };
  assert.equal(body?.name, expectedName, `Expected name "${expectedName}", got "${body?.name}"`);
});

Then('the membership response status is {int}', function (expectedStatus: number) {
  assert.equal(
    lastResponse?.status,
    expectedStatus,
    `Expected status ${expectedStatus}, got ${lastResponse?.status}`,
  );
});

Then('the group list response status is {int}', function (expectedStatus: number) {
  assert.equal(
    lastResponse?.status,
    expectedStatus,
    `Expected status ${expectedStatus}, got ${lastResponse?.status}`,
  );
});

Then('the group list contains {string}', function (expectedName: string) {
  const body = lastResponse?.body as { name?: string }[];
  assert.ok(Array.isArray(body), `Expected array body, got: ${JSON.stringify(body)}`);
  const found = body.some((g) => g.name === expectedName);
  assert.ok(
    found,
    `Expected group list to contain "${expectedName}", got: ${JSON.stringify(body)}`,
  );
});
