Feature: Backend: Scaffolding NestJS modular-monolith shell for contactbook-backend

  Scenario: Health endpoint returns 200 when database is reachable
    Given the contactbook-backend service is running with MOCK_INFRA enabled
    When a GET request is made to /health
    Then the response status is 200

  Scenario: Service fails fast when required env var is missing
    Given DATABASE_URL environment variable is not set
    When the service attempts to start without required configuration
    Then the process exits with a non-zero code

  Scenario: CORS preflight from allowed origin succeeds
    Given the contactbook-backend service is running with CORS enabled
    When an OPTIONS preflight request is sent from origin http://localhost:6482
    Then the response includes the Access-Control-Allow-Origin header with value http://localhost:6482

  Scenario: CORS preflight from unlisted origin receives no allow-origin header
    Given the contactbook-backend service is running with CORS enabled
    When an OPTIONS preflight request is sent from origin http://evil.example.com
    Then the response does not include the Access-Control-Allow-Origin header
