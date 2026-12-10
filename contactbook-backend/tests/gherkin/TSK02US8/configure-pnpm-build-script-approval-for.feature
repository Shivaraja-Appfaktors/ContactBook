Feature: Configure pnpm Build Script Approval for @nestjs/core and Regenerate Lockfile

  Scenario: pnpm-workspace.yaml approves @nestjs/core build scripts
    Given the contactbook-backend pnpm-workspace.yaml exists
    When the pnpm build approval configuration is read
    Then @nestjs/core is listed under allowBuilds as approved

  Scenario: pnpm install completes without ERR_PNPM_IGNORED_BUILDS error
    Given the contactbook-backend pnpm-workspace.yaml approves @nestjs/core
    When pnpm install is run in contactbook-backend
    Then the installation completes successfully without build script errors
