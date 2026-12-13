# rt03-q06-fork

Public throwaway repo for RT-03 Q06 tests T4.8 (fork pull request) and T4.9 (base commit with no CI run).
Fake invoice app, invented data, no dependencies, no secrets. Copied from the T4 test repo.

Test names carry criterion IDs such as `LL-FRD-7.AC2`.

Workflows:
- `ci.yml` (push to main, pull_request): tests with JUnit artifact `junit-head`; job `base-check` (option B) uploads `junit-base`.
- `trusted.yml` (pull_request_target): the T4.6c trusted-tests definition, unchanged.
- `report.yml` (workflow_run after `ci`): runs default-branch code only, reads the JUnit artifacts as data and creates one check run.

T4.9 note 1: this commit changes only the README and carries a skip instruction.
T4.9 note 2: this commit changes only the README; its CI run is cancelled on purpose.
T4.9 note 3: batched push, first commit.
T4.9 note 4: batched push, second commit.
