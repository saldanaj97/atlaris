#!/bin/sh
# Stop hook: block finishing while this session has changed files and no fresh evidence report.
# Report path: .claude/evidence/<branch with / replaced by ->.md
# Fresh = exists, non-empty, and newer than every file this session changed outside .claude/.
# Exit 2 blocks the stop and feeds stderr back to the agent.
#
# `require-evidence.sh baseline` runs as a SessionStart hook. It records the files already dirty
# when the session starts in .claude/evidence/.baseline-<session_id>; the file's mtime marks the
# start. It never overwrites an existing baseline, so resume and compact keep the original one.
# At Stop, a dirty file is this session's change when it is missing from the baseline or newer
# than it. Other sessions' earlier uncommitted work and untracked files are left out, so a
# read-only session can stop. Without a readable session_id or baseline (the hook was added
# mid-session, jq is missing) every dirty file counts, as before: the hook fails closed.

root="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null)}"
[ -n "$root" ] && cd "$root" || exit 0

input="$(cat)"
session_id="$(printf '%s' "$input" | jq -r '.session_id // empty' 2>/dev/null)" || session_id=""
case "$session_id" in
  *[!A-Za-z0-9_-]*) session_id="" ;;
esac
baseline=""
[ -n "$session_id" ] && baseline=".claude/evidence/.baseline-${session_id}"

dirty_files() {
  git status --porcelain --untracked-files=all 2>/dev/null | sed 's/^...//' | sed 's/.* -> //' | grep -v '^\.claude/' || true
}

if [ "$1" = "baseline" ]; then
  [ -n "$baseline" ] || exit 0
  mkdir -p .claude/evidence || exit 0
  # Drop baselines from sessions older than two weeks.
  find .claude/evidence -maxdepth 1 -name '.baseline-*' -mtime +14 -exec rm -f {} + 2>/dev/null
  [ -e "$baseline" ] || dirty_files > "$baseline"
  exit 0
fi

changed="$(dirty_files)"
if [ -n "$changed" ] && [ -n "$baseline" ] && [ -f "$baseline" ]; then
  changed="$(echo "$changed" | while IFS= read -r f; do
    if ! grep -Fxq -- "$f" "$baseline" || { [ -e "$f" ] && [ "$f" -nt "$baseline" ]; }; then
      echo "$f"
    fi
  done)"
fi
[ -z "$changed" ] && exit 0

branch="$(git rev-parse --abbrev-ref HEAD 2>/dev/null | tr '/' '-')"
report=".claude/evidence/${branch}.md"

if [ ! -s "$report" ]; then
  echo "Evidence report missing: $report. Write the exact commands you ran and their raw output there, then finish." >&2
  exit 2
fi

echo "$changed" | while IFS= read -r f; do
  [ -e "$f" ] && [ "$f" -nt "$report" ] && { echo "$f"; break; }
done | grep -q . && {
  echo "Evidence report $report is older than your latest change. Rerun the check from the brief and update the report, then finish." >&2
  exit 2
}

exit 0
