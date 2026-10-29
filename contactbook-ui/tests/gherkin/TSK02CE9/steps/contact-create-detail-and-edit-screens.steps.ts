import { setDefaultTimeout } from '@cucumber/cucumber';

// Route-accessibility scenarios for this task reuse the shared build+serve step definitions
// loaded globally from TSK02CE5's steps via cucumber.yaml's `import: tests/gherkin/**/*.steps.ts`.
// Those steps (BeforeAll build+serve, "a GET request is made to", status and HTML assertions)
// are available without duplication here — Cucumber resolves all step text globally.
setDefaultTimeout(180_000);
