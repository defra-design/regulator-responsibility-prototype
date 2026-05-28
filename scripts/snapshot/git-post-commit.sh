#!/bin/sh
#
# Canonical source for the auto-snapshot git post-commit hook.
# .git/hooks/ is not version-controlled, so this committed copy is the source
# of truth. Install (or reinstall after a fresh clone) with:
#
#   cp scripts/snapshot/git-post-commit.sh .git/hooks/post-commit
#   chmod +x .git/hooks/post-commit
#
# Re-snapshots any v3 page whose UI templates changed in the commit. Runs in
# the background, never blocks or fails a commit, and skips silently if the
# dev server isn't running. See CLAUDE-AGENTS.md ('Automatic snapshots on UI
# change') for the full system.

root=$(git rev-parse --show-toplevel)

git diff-tree --no-commit-id --name-only -r HEAD | grep -E '\.(njk|scss)$' | while IFS= read -r f; do
  nohup node "$root/scripts/snapshot/on-change.js" "$f" >/dev/null 2>&1 &
done

exit 0
