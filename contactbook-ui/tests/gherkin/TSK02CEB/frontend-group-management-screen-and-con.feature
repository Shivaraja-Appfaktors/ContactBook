Feature: Frontend: Group Management screen and Contact Detail group/tag controls

  Scenario: Group Management screen renders and lists groups
    Given the GroupsPage component is rendered with groups returned by the API
    When the component mounts
    Then group names are displayed in the list

  Scenario: Group creation shows 409 duplicate name error inline
    Given the GroupsPage component is rendered
    When a POST /groups returns 409 with duplicate name
    Then an inline error message appears below the input

  Scenario: Group delete removes group from list
    Given the GroupsPage component is rendered with one group
    When the delete button is clicked and DELETE /groups/g1 succeeds
    Then the group is removed from the list

  Scenario: Contact Detail shows tag remove control
    Given the ContactDetailPage is rendered with a contact having tags
    When the remove tag button is clicked
    Then DELETE /contacts/id/tags/tag is called and the tag is removed from view
