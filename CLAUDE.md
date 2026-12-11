# CLAUDE.md

## What this repo is

A personal toolkit, not an app. There is no build, no package manager and no test suite.

- `.claude/skills/`: 101 skills that Claude Code loads in any session opened here, including cloud sessions, where `/plugin` isn't available. Most are vendored from upstream repos; `README.md` lists each source, its pinned commit and its license.
- `tools/`: integration guides the marketing skills link to (`REGISTRY.md` is the index, `SETUP.md` the setup guide, `integrations/` and `clis/` one file per tool). Vendored; don't edit.
- `site/`: a single-page personal photo site (see below).
- `.mcp.json`: MCP servers for every session:
  - Context7 (library docs), no API key.
  - Supabase, read-only (`?read_only=true`; remove it to allow writes). On a local machine Claude Code signs in through the browser (OAuth). In cloud sessions there's no browser: a Supabase personal access token is saved as a network secret for `mcp.supabase.com` on the cloud environment, and the proxy adds it to requests. Never put the token in `.mcp.json`.
  - Firebase, the official server in the Firebase CLI (`npx -y firebase-tools@latest mcp`, run locally, not over HTTP). It picks its tools from `firebase.json` and the active project. It uses the CLI's sign-in: run `firebase login` on your own machine. Cloud sessions have no browser to sign in with, so there it only has the tools that need no account until another way to sign in is set up. Never commit a service-account key or `FIREBASE_TOKEN`.

## Pushing changes

- Changes to the taste skill (`.claude/skills/taste/`) are pre-approved for `master`: commit them, push them to `master` without asking, and tell the user once it's done. If the session also has a working branch, push there too so the two stay in step.
- If `master` has moved on, merge it in first (no force-push or rebase onto `master`).
- Everything else still follows the normal rules: work on the session's branch and ask before pushing to `master`.

## Vendored skills

- Don't edit vendored skills in place; changes are lost on the next update. To update one, copy the folder from a newer upstream checkout and update the commit in `README.md`.
- Keep each skill's license and notice files, and the credit for unslop (CC BY 4.0).
- When adding a skill, add a `README.md` section with its source, pinned commit, license and how to update it.
- Superpowers skills name each other as `superpowers:<name>`; here that means the skill `<name>`. Don't commit the specs and plans they write to `docs/superpowers/`: keep them in the scratchpad unless the user asks to keep one.
- To create or edit a skill in this repo (the taste skill included), use `skill-creator`, not Superpowers' `writing-skills`.

## Taste skill

`.claude/skills/taste/` is the one skill written for this repo, and the user's own standards: the "user's references" section in `SKILL.md` lists what they admire (Figma, Canva, Apple and Strix, the open-source AI security agent) and when each fits. Add new references there when the user names one.

To judge any page, render it first: `node .claude/skills/taste/scripts/screenshot.js <url-or-file> <out-dir>` saves desktop (1440px) and phone (390px) screenshots. Write them to the scratchpad unless asked to keep them.

## The site (`site/`)

- `site/index.html` is a self-contained Arabic, right-to-left page ("حكاية شتاء", a winter story): inline CSS and one inline script, Google Fonts (Noto Kufi Arabic for the hero headline only, IBM Plex Sans Arabic for everything else).
- Three colour moods set by `data-mood` on `<html>`: `snow`, `night` and `ember`. Each mood defines the same CSS variables; add new colours as variables in all three.
- It has already been through an unslop pass. Keep it quiet: no glow blobs, gradients or looping motion; snow only in the hero; spacing on a 4px scale; captions always visible; use logical properties (`inline-start`, not `left`) so RTL holds.
- `site/images/` are the user's personal photos of real people. Don't replace them with stock or generated images, and don't publish the page anywhere without asking.

## Cloud sessions

- Sessions run in a temporary container: anything not committed and pushed is lost.
- `/plugin` isn't available. Add skills to `.claude/skills/` and MCP servers to `.mcp.json` instead.
- Tools that keep memory on the local machine (such as claude-mem) don't work here; keep durable project notes in this file.
