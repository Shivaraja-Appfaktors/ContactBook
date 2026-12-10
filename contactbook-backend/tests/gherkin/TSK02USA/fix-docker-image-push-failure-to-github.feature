Feature: Fix Docker Image Push Failure to GitHub Container Registry (GHCR)

  Scenario: Workflow job declares packages write permission
    Given the ace-ci-build workflow file exists
    When the build job permissions section is examined
    Then the job has packages write permission declared

  Scenario: Docker login step uses repository owner as username
    Given the ace-ci-build workflow file exists
    When the Docker login to ghcr.io step is examined
    Then the username is set to github.repository_owner

  Scenario: All service images reference correct lowercase GHCR paths
    Given the ace-ci-build workflow file exists
    When the Docker push steps are examined
    Then all image references use the lowercase ghcr.io shivaraja-appfaktors contactbook path
