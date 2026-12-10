Feature: Fix Docker Build Failure Due to Ignored pnpm Build Scripts

  Scenario: pnpm-workspace.yaml approves @nestjs/core build scripts
    Given the contactbook-backend pnpm-workspace.yaml file exists
    When the workspace configuration content is examined
    Then allowBuilds includes @nestjs/core set to true

  Scenario: pnpm install frozen-lockfile succeeds when pnpm-workspace.yaml is present
    Given the contactbook-backend directory contains package.json pnpm-lock.yaml and pnpm-workspace.yaml
    When pnpm install with frozen-lockfile is run using those files
    Then the installation completes successfully with exit code 0
