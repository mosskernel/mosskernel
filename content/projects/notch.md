---
name: notch
order: 4
tags: [C++, GitHub Actions]
status: active
status_kind: active
repo: https://github.com/mosskernel/notch-cli
card: "One interface to build, test and lint any repository, and automatic versions from Conventional Commits."
---
notch is a project-agnostic project manager and versioning tool written in C++20. It gives every repository the same interface for running targets (`build`, `test`, `lint`, or anything else you define) regardless of language, and bumps versions and changelogs automatically from Conventional Commits.

```
[project]
name = "core"
version = "1.2.0"
tag = "core@{version}"

[targets.build]
command = "make"
depends_on = ["generate", "types/build"]
```

A `notch-workspace.toml` groups projects across a monorepo or side-by-side repositories so targets and releases can span them. Projects can declare `bundles` and `uses` relationships to propagate version bumps when bundled code changes or warn on major-version drift, while still working standalone when run on their own.

On the CI side, [notch-action](https://github.com/mosskernel/notch-action) is a companion set of GitHub Actions (still in development) that keeps a release pull request open and handles tagging and publishing once it merges.
