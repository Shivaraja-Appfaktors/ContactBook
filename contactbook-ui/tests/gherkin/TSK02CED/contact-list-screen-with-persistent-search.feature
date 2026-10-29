Feature: Frontend: Contact List screen with persistent search and group filter

  Scenario: Contact List route is accessible via the SPA
    Given the contactbook-ui app is built and served
    When a GET request is made to "/contacts"
    Then the response status is 200
    And the response content is HTML with a root element

  Scenario: Contact List route with search param preserves SPA routing
    Given the contactbook-ui app is built and served
    When a GET request is made to "/contacts?search=alice"
    Then the response status is 200
    And the response content is HTML with a root element

  Scenario: Contact List route with groupId param preserves SPA routing
    Given the contactbook-ui app is built and served
    When a GET request is made to "/contacts?groupId=g1"
    Then the response status is 200
    And the response content is HTML with a root element
