---
name: pr-review-follow-up
description: Apply Atlaris repository policy to the shared GitHub PR review follow-up workflow.
---

# Atlaris pr-review-follow-up overlay

Read the target checkout's `AGENTS.md`, `ENGINEERING_RULES.md`, and `.cursor/rules/selective-verification.mdc`. This file adds repository policy; it does not define a second workflow.

Load the user-scoped `pr-review-follow-up` skill from the available skill catalog (on this installation, `~/.agents/skills/pr-review-follow-up/SKILL.md`; otherwise check `~/.codex/skills/pr-review-follow-up/SKILL.md`). Select that distinct user-scoped file, not this overlay, and execute its workflow once. Resolve its references relative to its own directory. If the shared skill is unavailable, report the missing dependency rather than inventing its procedure.

Repository verification timing and scope come only from `.cursor/rules/selective-verification.mdc`. Preserve the user's authorized scope, unrelated work, and separate local and hosted evidence.
