---
description: |
    Manage stacked branches and pull requests with the gh-stack GitHub CLI extension. Use when the user wants to create, push, rebase, sync, navigate, or view stacks of dependent PRs. Triggers on tasks involving stacked diffs, dependent pull requests, branch chains, or incremental code review workflows.
metadata:
    author: github
    github-path: skills/gh-stack
    github-ref: refs/tags/v0.1.0
    github-repo: https://github.com/github/gh-stack
    github-tree-sha: c95c8b5b4dd850f3fef007b304428f5684f2fb87
    version: 0.0.9
name: gh-stack
---
# gh-stack

Manage real dependency chains of branches and PRs through the installed GitHub CLI extension. Inspect the target repo, branch, remotes, dirty state, intended base, and live stack state first. Choose layers from actual dependencies; independent changes need not be stacked. Preserve unrelated work and branch names explicitly supplied by the user.

## Essential operating rules

- Use GitHub CLI only. Check `gh stack --help` and `gh stack view --json` for the installed contract and current state. Do not install/configure anything merely to perform an already-supported read.
- Supply explicit branch names for `init`, `add`, and `checkout`; use `--json` for `view` and the supported non-interactive flags for mutations. Inspect the relevant command help when flags or behavior are uncertain.
- Use ordinary `git add` with named files/hunks and `git commit` when authorized. Preserve deliberate commit boundaries; do not use automatic all-file staging by default.
- Scope the target remote from actual configuration. Use `--remote` where supported; change repository config only when needed for an authorized operation, preserving existing values.
- Rebase dependent layers after changing their foundation, only within the authorized history-editing scope. Serialize git-index and stack mutations; do not switch branches over another agent's work.
- Read-only inspection does not authorize commits, pushes, PRs, rebases, cleanup, or merges. In particular, `sync` can fetch, rebase, push, and change stack state; `--prune` deletes branches. Verify the exact scope before an authorized consequential operation.
- For authorized stacked-PR publication, use the installed non-interactive submission contract (documented here as `submit --auto`), then set accurate titles/descriptions as needed. Preserve generated footer markers.
- For an explicitly authorized stack merge, use the installed stack merge command and explicit target/method. Refresh required checks, review state, and candidate SHAs first. Do not infer approval to merge from stack creation or PR publication.
- Re-query stack/PR state after mutations. A successful process exit alone does not prove sync, publication, or merge happened; inspect aborted-sync messages and the actual result.

## Read only the needed reference section

The detailed CLI manual is [references/commands-and-workflows.md](references/commands-and-workflows.md). Its examples illustrate syntax, not authorization or a mandatory sequence. Current installed help and the user's repository policy govern when they differ.

- For designing layers: [Thinking about stack structure](references/commands-and-workflows.md#thinking-about-stack-structure).
- For a command lookup: [Quick reference](references/commands-and-workflows.md#quick-reference).
- For creating a stack, mid-stack edits, sync, or squash-merge recovery: [Workflows](references/commands-and-workflows.md#workflows); read only the matching workflow.
- For conflicts or failed commands: [Exit codes and error recovery](references/commands-and-workflows.md#exit-codes-and-error-recovery) and the matching recovery section.
- For interface constraints: [Known limitations](references/commands-and-workflows.md#known-limitations).

Keep verification proportional to the changed behavior and the target repository's policy. Report exact branches/PRs, actions completed, and remaining blockers without repeating the manual.
