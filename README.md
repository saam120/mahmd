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

## UI/UX Pro Max skills

`.claude/skills/` also holds the skills from
[nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)
(commit `9ea32ac`, MIT license: see `LICENSE-ui-ux-pro-max`; `ui-styling` carries
its own Apache 2.0 `LICENSE.txt`): ui-ux-pro-max, banner-design, brand, design,
design-system, slides and ui-styling. Their scripts run with Python 3.

To update, copy `.claude/skills/*` from a newer checkout of the upstream repo.
