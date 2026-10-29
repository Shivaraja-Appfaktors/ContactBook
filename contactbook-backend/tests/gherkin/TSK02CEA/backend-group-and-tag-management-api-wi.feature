Feature: Backend: Group and tag management API with Group Membership Service

  Scenario: Create group returns 201 with unique name
    Given the group backend is running with MOCK_INFRA enabled
    When POST /groups is called with name "Clients"
    Then the group response status is 201
    And the group response body contains name "Clients"

  Scenario: Duplicate group name returns 409 Conflict
    Given the group backend is running with MOCK_INFRA enabled
    And a group named "Partners" already exists
    When POST /groups is called with name "Partners"
    Then the group response status is 409

  Scenario: Assign contact to group is idempotent with 204
    Given the group backend is running with MOCK_INFRA enabled
    And a group named "VIPs" is created and a contact named "Alice" is created
    When PUT to assign the contact to the group is invoked
    Then the membership response status is 204
    When PUT to assign the contact to the group is invoked again
    Then the membership response status is 204

  Scenario: List groups returns 200 with all groups
    Given the group backend is running with MOCK_INFRA enabled
    And a group named "TeamAlpha" already exists
    When GET /groups is called
    Then the group list response status is 200
    And the group list contains "TeamAlpha"
