Feature: Frontend: Contact Create, Detail and Edit screens

  Scenario: Contact Create route is accessible via the SPA
    Given the contactbook-ui app is built and served
    When a GET request is made to "/contacts/new"
    Then the response status is 200
    And the response content is HTML with a root element

  Scenario: Contact Detail route accepts parameterised contact IDs
    Given the contactbook-ui app is built and served
    When a GET request is made to "/contacts/test-id-123"
    Then the response status is 200
    And the response content is HTML with a root element

  Scenario: Contact Edit route accepts nested parameterised paths
    Given the contactbook-ui app is built and served
    When a GET request is made to "/contacts/test-id-123/edit"
    Then the response status is 200
    And the response content is HTML with a root element
