# mahmd

## Marketing skills

`.claude/skills/` holds the marketing skills from
[coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills)
(commit `4ce9f73`, MIT license: see `LICENSE-marketingskills`). Claude Code loads
them automatically in any session opened on this repository, including cloud
sessions, where `/plugin install` isn't available.

`tools/` holds the integration guides that several skills link to.

To update, copy `skills/*` and `tools/` from a newer checkout of the upstream repo.

## Anthropic skills

`.claude/skills/` also holds the skills from
[anthropics/skills](https://github.com/anthropics/skills) (commit `c82f95b`):
academy-guide, algorithmic-art, brand-guidelines, canvas-design, claude-api,
discernment-nudge, doc-coauthoring, docx, frontend-design, internal-comms,
mcp-builder, pdf, pptx, skill-creator, slack-gif-creator, theme-factory,
web-artifacts-builder, webapp-testing and xlsx. Each is Apache 2.0, with its
license in its own `LICENSE.txt`; third-party notices are in
`THIRD_PARTY_NOTICES-anthropic-skills.md`.

To update, copy `skills/*` from a newer checkout of the upstream repo.

## Taste skill

`.claude/skills/taste/` is a skill written for this repository. It gives Claude a
point of view for judging and improving the quality of any work (design, copy,
decks, product decisions, code): pick one option, be specific, prefer
subtraction, and cut templated defaults. Edit it to match your own standards.

## Archify skills

`.claude/skills/archify/` and `.claude/skills/archify-pr/` come from
[tt-a1i/archify](https://github.com/tt-a1i/archify) (v3.3.5, commit `ab5b2bc`).
They turn ideas, plans and codebases into interactive HTML diagrams and
one-page explainers, and walk through pull requests. Apache 2.0: the license,
`LICENSE-MIT`, `NOTICE` and `THIRD_PARTY_NOTICES.md` are inside each skill folder.
The CLI needs Node 18 or later.

To update, copy `archify/` and `archify-pr/` from a newer checkout of the upstream repo.

## Unslop skill

`.claude/skills/unslop/` comes from
[heydamir/unslop](https://github.com/heydamir/unslop) (commit `8091f22`) by
Damir Sokolovsky ([@heydamir](https://x.com/heydamir)). It audits vibecoded,
AI-looking UI for the usual tells (purple gradients, glows, emoji labels,
uneven spacing, hype copy), sets a direction from the product, then fixes the
screen in nine passes. CC BY 4.0: keep the credit; the license is in
`LICENSE` inside the skill folder. The optional snapshot and story-video
scripts need Playwright, and the video also needs ffmpeg.

To update, copy `skills/unslop/` from a newer checkout of the upstream repo.

## Motion skills

`.claude/skills/` also holds the 10 core skills from
[iart-ai/motion-skills](https://github.com/iart-ai/motion-skills) (commit `eaa7341`):
animated-infographic, animation-principles, chart-animation, explainer-video,
javascript-animation, lower-thirds, motion-art-direction, remotion-video,
repo-launch-video and talking-head-b-roll. They make motion graphics and video
from code (canvas, Remotion, HTML), with render and frame-check scripts. MIT
license: see `LICENSE-motion-skills`. Rendering needs Node and ffmpeg;
talking-head-b-roll's transcription uses a local whisper.cpp model or an optional
ElevenLabs key.

To update, copy `skills/*` from a newer checkout of the upstream repo (the
upstream `skills.sync.json` lists which pack repo each skill comes from).

## Superpowers skills

`.claude/skills/` also holds 14 of the 15 skills from
[obra/superpowers](https://github.com/obra/superpowers) (commit `22f0b46`) by
Jesse Vincent: brainstorming, diagnosing-superpowers, dispatching-parallel-agents,
executing-plans, finishing-a-development-branch, receiving-code-review,
requesting-code-review, subagent-driven-development, systematic-debugging,
test-driven-development, using-git-worktrees, verification-before-completion,
writing-plans and writing-skills. They give Claude a software-development
workflow: brainstorm, plan, test first, debug systematically, review and verify
before calling work done. MIT license: see `LICENSE-superpowers`.

- using-superpowers and the upstream SessionStart hook are left out on purpose:
  they make every session start with skill checks and send any creative work
  through brainstorming first, which is too heavy for small edits here.
- The skills refer to each other as `superpowers:<name>` (for example
  `superpowers:writing-plans`). Here they are plain project skills, so
  `superpowers:<name>` means the skill `<name>`.
- The brainstorming visual companion keeps its files in `.superpowers/`, which
  `.gitignore` excludes. It reports its version as "unknown" because the
  upstream `package.json` isn't vendored.

To update, copy `skills/*` except `using-superpowers` from a newer checkout of
the upstream repo.

## CLI-Anything skill

`.claude/skills/cli-anything/` comes from
[HKUDS/CLI-Anything](https://github.com/HKUDS/CLI-Anything) (commit `34f5195`).
It builds, refines, tests and validates a stateful Python command-line
interface (a "harness") for a GUI application from its source code or GitHub
repository, so an agent can drive the software from the terminal. Apache 2.0:
the license is in `LICENSE` inside the skill folder. Generated harnesses need
Python 3.10 or later, and the target software installed to run end to end.

It is the upstream `codex-skill`, assembled by its own installer, which copies
the methodology (`HARNESS.md`, the build, refine, test, validate and list
specifications, guides and helper scripts) from `cli-anything-plugin/` into one
self-contained folder. The instructions say "Codex" but are not specific to it;
the same skill works in Claude Code. The installer, its tests and the
Codex-only `agents/openai.yaml` are left out. The 71 ready-made per-app skills
and the CLI-Hub catalog skill upstream are not included.

To update, from a newer upstream checkout run
`CODEX_HOME=<tmp> bash codex-skill/scripts/install.sh`, copy
`<tmp>/skills/cli-anything/` here without `agents/`, `tests/` and the install
scripts, and add the repo's `LICENSE`.

## Supabase skills

`.claude/skills/supabase/` and `.claude/skills/supabase-postgres-best-practices/`
come from [supabase-community/supabase-plugin](https://github.com/supabase-community/supabase-plugin)
(v0.1.17, commit `016bf5b`), Supabase's official plugin for coding agents.
`supabase` covers Supabase work in general (database, auth, Edge Functions,
Realtime, Storage, the CLI and MCP server, debugging); `supabase-postgres-best-practices`
holds Supabase's Postgres rules for schema, migrations, RLS, indexes and query
performance. MIT, as declared in the plugin manifest and the skill's front
matter; upstream ships no separate license file. The plugin's other part, the
Supabase MCP server, is already in `.mcp.json`.

To update, copy `skills/supabase/` and `skills/supabase-postgres-best-practices/`
from a newer checkout of the upstream repo.
