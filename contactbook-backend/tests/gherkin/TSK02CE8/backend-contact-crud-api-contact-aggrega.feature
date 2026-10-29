Feature: Backend: Contact CRUD API, Contact aggregate and schema migration

  Scenario: Create contact with valid payload returns 201
    Given the contacts backend is running with MOCK_INFRA enabled
    When POST /contacts is called with name "Alice Smith" email "alice@example.com" phone "+1234567890"
    Then the contacts response status is 201
    And the response body contains a contactId

  Scenario: Create contact with empty name returns 400
    Given the contacts backend is running with MOCK_INFRA enabled
    When POST /contacts is called with an empty name
    Then the contacts response status is 400

  Scenario: Get contact by id returns 200 with contact data
    Given the contacts backend is running with MOCK_INFRA enabled
    And a contact named "Bob Jones" has been created
    When GET /contacts by the created contactId
    Then the contacts response status is 200
    And the response body contains name "Bob Jones"

  Scenario: Get unknown contact returns 404
    Given the contacts backend is running with MOCK_INFRA enabled
    When GET /contacts by an unknown id
    Then the contacts response status is 404

  Scenario: Delete contact returns 204
    Given the contacts backend is running with MOCK_INFRA enabled
    And a contact named "Carol Test" has been created
    When DELETE /contacts by the created contactId
    Then the contacts response status is 204
