# CLAUDE.md

## Pushing changes

- Changes to the taste skill (`.claude/skills/taste/`) are pre-approved for `master`: commit them, push them to `master` without asking, and tell the user once it's done. If the session also has a working branch, push there too so the two stay in step.
- If `master` has moved on, merge it in first (no force-push or rebase onto `master`).
- Everything else still follows the normal rules: work on the session's branch and ask before pushing to `master`.
