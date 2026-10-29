import { setDefaultTimeout } from '@cucumber/cucumber';

// Scenarios for this task reuse the shared build+serve step definitions loaded globally
// from TSK02CE5's steps via cucumber.yaml's `import: tests/gherkin/**/*.steps.ts`.
// Steps available globally: "the contactbook-ui app is built and served",
// "a GET request is made to {string}", "the response status is {int}",
// "the response content is HTML with a root element".
setDefaultTimeout(180_000);
