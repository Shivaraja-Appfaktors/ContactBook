Feature: Backend: Contact search endpoint with group filter and sort

  Scenario: Search contacts returns matches for query term
    Given the search backend is running with MOCK_INFRA enabled
    And contacts named "Alice Smith" and "Bob Jones" exist
    When GET /contacts is called with query "alice"
    Then the search response status is 200
    And the search results contain exactly 1 contact
    And the first result name is "Alice Smith"

  Scenario: Invalid sort field returns 400 bad request
    Given the search backend is running with MOCK_INFRA enabled
    When GET /contacts is called with sort "invalid_field"
    Then the search response status is 400

  Scenario: Non-existent group ID returns 400 bad request
    Given the search backend is running with MOCK_INFRA enabled
    When GET /contacts is called with groupId "a1b2c3d4-e5f6-4a7b-8c9d-e0f1a2b3c4d5"
    Then the search response status is 400
