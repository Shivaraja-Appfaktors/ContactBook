import { Given, When, Then, AfterAll } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { execSync } from 'node:child_process';

const backendDir = path.resolve(__dirname, '../../../..');
let workspaceYamlContent: string;
let installExitCode: number;
let tempDir: string | null = null;

AfterAll(() => {
  if (tempDir) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

Given('the contactbook-backend pnpm-workspace.yaml file exists', () => {
  const yamlPath = path.join(backendDir, 'pnpm-workspace.yaml');
  assert.ok(fs.existsSync(yamlPath), `pnpm-workspace.yaml not found at ${yamlPath}`);
  workspaceYamlContent = fs.readFileSync(yamlPath, 'utf-8');
});

When('the workspace configuration content is examined', () => {
  assert.ok(workspaceYamlContent, 'Workspace YAML content is empty');
});

Then('allowBuilds includes @nestjs\\/core set to true', () => {
  assert.ok(
    workspaceYamlContent.includes('allowBuilds'),
    'pnpm-workspace.yaml does not contain allowBuilds field',
  );
  assert.ok(
    workspaceYamlContent.includes("'@nestjs/core'"),
    'pnpm-workspace.yaml does not list @nestjs/core in allowBuilds',
  );
  assert.ok(
    workspaceYamlContent.includes('true'),
    'pnpm-workspace.yaml does not set @nestjs/core allowBuilds to true',
  );
});

Given(
  'the contactbook-backend directory contains package.json pnpm-lock.yaml and pnpm-workspace.yaml',
  () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pnpm-test-'));
    for (const file of ['package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml']) {
      fs.copyFileSync(path.join(backendDir, file), path.join(tempDir, file));
    }
    assert.ok(fs.existsSync(path.join(tempDir, 'pnpm-workspace.yaml')));
  },
);

When('pnpm install with frozen-lockfile is run using those files', () => {
  try {
    execSync('pnpm install --frozen-lockfile', {
      cwd: tempDir!,
      stdio: 'pipe',
      timeout: 120000,
    });
    installExitCode = 0;
  } catch (err: any) {
    installExitCode = err.status ?? 1;
  }
});

Then('the installation completes successfully with exit code 0', () => {
  assert.strictEqual(
    installExitCode,
    0,
    `pnpm install --frozen-lockfile failed with exit code ${installExitCode}`,
  );
});
