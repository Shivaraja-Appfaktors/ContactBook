import { Given, Then, When } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Cucumber runs from the contactbook-backend directory (Taskfile dir:)
const SERVICE_DIR = resolve(process.cwd());
const WORKSPACE_YAML_PATH = resolve(SERVICE_DIR, 'pnpm-workspace.yaml');

let workspaceYamlContent: string = '';
let installOutput: string = '';
let installExitCode: number = 0;

Given('the contactbook-backend pnpm-workspace.yaml exists', function () {
  assert.ok(existsSync(WORKSPACE_YAML_PATH), `pnpm-workspace.yaml not found at ${WORKSPACE_YAML_PATH}`);
});

Given(/^the contactbook-backend pnpm-workspace\.yaml approves @nestjs\/core$/, function () {
  assert.ok(existsSync(WORKSPACE_YAML_PATH), `pnpm-workspace.yaml not found at ${WORKSPACE_YAML_PATH}`);
  workspaceYamlContent = readFileSync(WORKSPACE_YAML_PATH, 'utf-8');
  assert.ok(
    workspaceYamlContent.includes('@nestjs/core'),
    'pnpm-workspace.yaml does not reference @nestjs/core',
  );
});

When('the pnpm build approval configuration is read', function () {
  workspaceYamlContent = readFileSync(WORKSPACE_YAML_PATH, 'utf-8');
});

When('pnpm install is run in contactbook-backend', function () {
  try {
    installOutput = execSync('pnpm install', {
      cwd: SERVICE_DIR,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    installExitCode = 0;
  } catch (err: unknown) {
    const execError = err as { status?: number; stdout?: string; stderr?: string; message?: string };
    installExitCode = execError.status ?? 1;
    installOutput = (execError.stdout ?? '') + (execError.stderr ?? '') + (execError.message ?? '');
  }
});

Then(/^@nestjs\/core is listed under allowBuilds as approved$/, function () {
  assert.ok(
    workspaceYamlContent.includes('allowBuilds'),
    `Expected pnpm-workspace.yaml to contain 'allowBuilds', got:\n${workspaceYamlContent}`,
  );
  assert.ok(
    workspaceYamlContent.includes('@nestjs/core'),
    `Expected @nestjs/core to be listed under allowBuilds, got:\n${workspaceYamlContent}`,
  );
});

Then('the installation completes successfully without build script errors', function () {
  assert.equal(
    installExitCode,
    0,
    `pnpm install failed with exit code ${installExitCode}. Output:\n${installOutput}`,
  );
  assert.ok(
    !installOutput.includes('ERR_PNPM_IGNORED_BUILDS'),
    `pnpm install reported ERR_PNPM_IGNORED_BUILDS. Output:\n${installOutput}`,
  );
});
