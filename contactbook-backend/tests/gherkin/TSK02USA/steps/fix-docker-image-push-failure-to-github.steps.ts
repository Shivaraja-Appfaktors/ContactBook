import { Given, When, Then } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import * as fs from 'node:fs';
import * as path from 'node:path';

const workspaceRoot = path.resolve(__dirname, '../../../../..');
const workflowPath = path.join(workspaceRoot, '.github', 'workflows', 'ace-ci-build.yml');

let workflowContent: string;

Given('the ace-ci-build workflow file exists', () => {
  assert.ok(fs.existsSync(workflowPath), `Workflow file not found at ${workflowPath}`);
  workflowContent = fs.readFileSync(workflowPath, 'utf-8');
});

When('the build job permissions section is examined', () => {
  assert.ok(workflowContent, 'Workflow content is empty');
});

Then('the job has packages write permission declared', () => {
  assert.ok(
    workflowContent.includes('packages: write'),
    'Workflow does not declare "packages: write" permission — GHCR push requires this',
  );
});

When('the Docker login to ghcr.io step is examined', () => {
  assert.ok(workflowContent, 'Workflow content is empty');
});

Then('the username is set to github.repository_owner', () => {
  assert.ok(
    workflowContent.includes('github.repository_owner'),
    'Docker login step does not use github.repository_owner as username — using github.actor can cause "denied" errors when the actor differs from the registry namespace owner',
  );
  assert.ok(
    !workflowContent.includes('username: ${{ github.actor }}'),
    'Docker login step still uses github.actor — must be changed to github.repository_owner',
  );
});

When('the Docker push steps are examined', () => {
  assert.ok(workflowContent, 'Workflow content is empty');
});

Then('all image references use the lowercase ghcr.io shivaraja-appfaktors contactbook path', () => {
  const expectedPaths = [
    'ghcr.io/shivaraja-appfaktors/contactbook/contactbook-ui',
    'ghcr.io/shivaraja-appfaktors/contactbook/contactbook-backend',
    'ghcr.io/shivaraja-appfaktors/contactbook/contactbook-db',
  ];
  for (const imagePath of expectedPaths) {
    assert.ok(
      workflowContent.includes(imagePath),
      `Workflow does not contain expected lowercase image reference: ${imagePath}`,
    );
    const uppercasePattern = imagePath.replace('shivaraja-appfaktors', 'Shivaraja-Appfaktors');
    assert.ok(
      !workflowContent.includes(uppercasePattern),
      `Image reference must be fully lowercase for GHCR: found uppercase variant of ${imagePath}`,
    );
  }
});
