import {
  BeforeAll,
  AfterAll,
  Given,
  When,
  Then,
  setDefaultTimeout,
} from '@cucumber/cucumber';
import { ChildProcess, spawn, execSync } from 'node:child_process';
import { strict as assert } from 'node:assert';
import * as path from 'node:path';
import * as fs from 'node:fs';
import { fileURLToPath } from 'node:url';

setDefaultTimeout(180_000);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UI_DIR = path.resolve(__dirname, '../../..');

const TEST_PORT = 6485;
let serveProcess: ChildProcess | null = null;

// State shared across steps in a scenario
let lastStatus = 0;
let lastBody = '';
let lastContentType = '';

BeforeAll(async function () {
  if (!fs.existsSync(path.join(UI_DIR, 'node_modules'))) {
    execSync('npm install', { cwd: UI_DIR, stdio: 'pipe' });
  }
  execSync('npm run build', { cwd: UI_DIR, stdio: 'pipe' });

  await new Promise<void>((resolve, reject) => {
    serveProcess = spawn(
      'npx',
      ['serve', 'dist', '--listen', `tcp://0.0.0.0:${TEST_PORT}`, '--single'],
      { cwd: UI_DIR, stdio: 'pipe' },
    );

    serveProcess.on('error', reject);

    const poll = async () => {
      for (let i = 0; i < 40; i++) {
        try {
          const res = await fetch(`http://localhost:${TEST_PORT}/`);
          if (res.ok) { resolve(); return; }
        } catch { /* still starting */ }
        await new Promise((r) => setTimeout(r, 500));
      }
      reject(new Error('Static server did not start within 20s'));
    };
    // give the process a moment before polling
    setTimeout(poll, 300);
  });
});

AfterAll(function () {
  if (serveProcess) {
    serveProcess.kill('SIGTERM');
    serveProcess = null;
  }
});

Given('the contactbook-ui app is built and served', function () {
  // Server was started in BeforeAll; nothing to do here
});

When('a GET request is made to {string}', async function (routePath: string) {
  const res = await fetch(`http://localhost:${TEST_PORT}${routePath}`);
  lastStatus = res.status;
  lastContentType = res.headers.get('content-type') ?? '';
  lastBody = await res.text();
});

Then('the response status is {int}', function (expectedStatus: number) {
  assert.equal(lastStatus, expectedStatus, `Expected status ${expectedStatus}, got ${lastStatus}`);
});

Then('the response content is HTML with a root element', function () {
  assert.ok(
    lastContentType.includes('text/html'),
    `Expected Content-Type to include text/html, got: ${lastContentType}`,
  );
  assert.ok(
    lastBody.includes('id="root"'),
    'Expected HTML response to contain <div id="root">',
  );
});
