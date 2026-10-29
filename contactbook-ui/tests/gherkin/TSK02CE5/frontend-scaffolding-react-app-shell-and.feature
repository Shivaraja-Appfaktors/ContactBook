Feature: Frontend: Scaffolding React app shell and Docker runtime for contactbook-ui

  Scenario: App shell is built and serves HTML at the contacts route
    Given the contactbook-ui app is built and served
    When a GET request is made to "/contacts"
    Then the response status is 200
    And the response content is HTML with a root element

  Scenario: SPA routing serves index.html for deep client-side routes
    Given the contactbook-ui app is built and served
    When a GET request is made to "/contacts/999"
    Then the response status is 200
    And the response content is HTML with a root element

  Scenario: Groups route is accessible as a client-side route
    Given the contactbook-ui app is built and served
    When a GET request is made to "/groups"
    Then the response status is 200
    And the response content is HTML with a root element
