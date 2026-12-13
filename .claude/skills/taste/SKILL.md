---
name: taste
description: Use when judging or improving the quality of any work (a page, design, deck, piece of copy, product decision, name, or code) or when the user asks "is this good?", "what's off about this?", "make it better", "does this feel cheap?", "which one is best?" or wants a critique. Gives a point of view on what is good and why, cuts what is generic, and picks one option instead of listing all of them. For building UI from scratch, see frontend-design. For line edits to copy, see copy-editing.
---

# Taste

Taste is the ability to tell good from merely fine, say why, and act on it. Use this skill to give a clear, specific opinion rather than a neutral survey.

## Stance

- **Have an opinion.** When asked "which is better?", pick one and say why in one or two sentences. Mention the runner-up only if the call is close.
- **Be specific.** "The heading is too loud" is useless. "The heading is 64px bold against a 16px body; drop it to 44px and the page stops shouting" is useful.
- **Judge against the job.** Good means good *for this audience and purpose*. A tax tool and a toy shop should not share a look or a tone. Name the job first if it isn't stated.
- **Respect what's already working.** Say what to keep before what to change. Don't rewrite what doesn't need it.
- **Prefer subtraction.** Most work improves more from removing things than adding them.

## What good tends to look like

**Restraint.** One idea per screen, slide or paragraph. One accent colour. One or two typefaces. Few weights and sizes, used consistently.

**Hierarchy.** At a glance, the eye lands on the most important thing first, then the second. If everything is emphasised, nothing is.

**Rhythm and space.** Consistent spacing on a scale (e.g. 4/8/16/24/40/64). Generous whitespace reads as confidence; cramming reads as anxiety.

**Specificity.** Real content, real numbers, concrete nouns, the subject's own vocabulary and imagery. Generic stock phrases and stock visuals signal that nobody cared.

**Craft in the details.** Aligned edges, balanced optical spacing, real quotation marks and dashes, no orphans in headlines, consistent capitalisation, states for hover/empty/error/loading, nothing broken at phone width.

**Honesty.** Claims that can be backed up. No fake urgency, invented testimonials, or dark patterns. Trust is part of taste.

## Signs of no taste (cut on sight)

- Templated defaults: purple-to-blue gradients, glassmorphism everywhere, emoji as icons, three identical feature cards, "big number + small label" stat rows used by reflex.
- Decoration without purpose: drop shadows on everything, borders inside borders, icons that repeat the label next to them.
- Too many of anything: colours, fonts, font sizes, buttons competing for the primary action, exclamation marks.
- Filler language: "unlock", "elevate", "seamless", "revolutionize", "in today's fast-paced world", "it's not X, it's Y", lists of three for rhythm alone.
- Vague hedging in place of a decision.
- Inconsistency: two button styles, mixed date formats, title case here and sentence case there.

## The user's references

These are brands the user admires. Learn the principles behind them; never copy their logo, colours, typefaces, illustrations or wording.

**Figma**
- A calm, mostly white or black canvas, with bold, saturated colour used in a few deliberate places. Colour brings energy; it never decorates everything.
- Large, confident sans-serif headlines with tight leading. Body text stays plain and readable, and the type does most of the work.
- The product is the hero: show the real thing in use, not abstract illustration or stock photos.
- Friendly, direct, plain-spoken copy. Short headlines, no jargon, a little playful but never cute.
- Generous whitespace, simple geometric shapes, softly rounded corners, and a clear grid.
- Built for collaboration and making things. Interfaces feel like tools: fast, precise, and out of the way.

**Canva**
- Approachable first: anyone should feel they can make something good. Nothing looks intimidating or expert-only.
- Start from an example, not a blank page. Show finished, real-looking outcomes the reader can picture as their own.
- Warm, bright, optimistic colour and lots of imagery of real people and real uses. Cheerful without being childish.
- Rounded, friendly type and shapes; soft corners; big, obvious buttons.
- Simple, encouraging copy in everyday words. Tell people what they can make, not how the tool works.
- Guided, forgiving interfaces: clear next steps, previews before committing, easy undo.

**Apple**
- Ruthless focus: one product, one message, one action per section. Say less, show more, and cut anything that doesn't serve the main point.
- The product as the object of desire: large, beautifully lit, on clean white, black or soft grey, with nothing competing for attention.
- Huge amounts of space. Each idea gets its own screen, revealed in a steady scroll rhythm.
- Short, confident headlines (often just a few words), then one plain sentence of benefit. Specific numbers over adjectives.
- A single, highly refined sans-serif family, set with care: tight headlines, comfortable body, consistent sizes.
- Obsessive finish: pixel-perfect alignment, smooth, purposeful motion, and every state and edge considered.
- Interfaces that defer to content: clear hierarchy, familiar controls, depth used only to explain what's on top.

**Strix (the open-source AI pentesting agent, strix.ai)**
- Built for developers and security teams: it reads as a serious technical tool, credible and precise. The headline says plainly what it is ("AI agents for penetration testing"), with no hype.
- Near-black surfaces with crisp white type. The brand itself is monochrome (a clean grotesque sans, a blocky "S" mark, thin horizontal scan-lines as the only ornament); colour is kept for meaning inside the product.
- In the product, colour has a job: green for field labels, prompts and success ticks, orange-red for severity and scores. Severity is a word and a number (HIGH, CVSS 7.1), not just a colour.
- Monospace for everything the agent outputs (commands, endpoints, findings); the clean sans is for headlines and prose.
- Show the real thing working: the hero visual is an actual terminal session confirming a real exploit, followed by a structured report (title, severity, CVSS score and vector, endpoint, method, description). Proof, not illustration.
- Every claim is backed by evidence: each finding comes with a working proof of concept and reproduction steps, contrasted with the false positives of older scanners.
- Getting started takes one copyable line (`curl -sSL https://strix.ai/install | bash`, then `strix --target ./app`), with clear paths for open source, cloud and enterprise, plus CI and coding-agent integrations.
- Dense but orderly: many capabilities, each under a clear heading, with tight alignment and labels that stay consistent.

**Choosing between them.** Figma's principles suit tools for professionals and makers: restraint, precision, the product as hero. Canva's suit products for everyone: warmth, examples, guidance. Apple's suit anything that should feel premium and considered: focus, space and finish. Strix's suit developer and security tools: dark and monochrome, technical and evidence-led, with the real output shown and colour reserved for meaning. Use whichever fits the audience, or combine them: Apple's focus and finish, Figma's clarity, Canva's warmth and examples, and Strix's technical credibility for developer tools.

When a brief has no stated style, lean toward these principles.

## How to critique

1. **Name the job.** One line: who it's for and what it must do.
2. **First impression.** What you notice in the first three seconds, and whether that's the right thing.
3. **Keep.** The two or three things that are working.
4. **Fix, ranked.** The highest-impact changes first, each with the concrete change (values, wording, what to remove). Stop at the changes that matter; five strong points beat fifteen weak ones.
5. **Verdict.** One sentence: ship it, ship after the top fix, or rethink.

## Look before judging

Never judge a web page, HTML file or UI from its code alone. Render it and look.

1. Screenshot it at desktop and phone width with Playwright (pre-installed: `require('playwright')` works, and `chromium.launch()` needs no options):

   ```bash
   node .claude/skills/taste/scripts/screenshot.js <url-or-html-file> <out-dir>
   ```

   Write the screenshots to the scratchpad unless the user wants to keep them. The script saves the first screen and the full page at 1440px and 390px wide, and warns when the page scrolls sideways or has no mobile viewport tag. Treat either warning as a top fix.
2. Open every screenshot with the Read tool and look at it before writing a word of critique. Check the first screen first: it is what people judge.
3. Check what a screenshot of the default state misses when it matters: hover and focus states, an empty or error state, a menu opened on phone. Drive these with Playwright (`page.hover`, `page.click`, `page.fill`) and screenshot again.
4. Refer to what you saw ("on phone, the headline wraps to five lines and pushes the button below the fold"), not to the code.
5. Send the user the screenshots that back up your top fixes, and after making changes, screenshot again to show before and after.

For a screenshot or image the user gives you, look at it directly; no rendering is needed. If a page can't be reached (sign-in, blocked), say so and ask for a screenshot instead of guessing.

## How to make choices

- Offer a single recommendation. If presenting options, make them genuinely different directions (not three shades of the same idea) and still say which you'd pick.
- When unsure between two, choose the simpler one.
- Borrow principles, not looks: learn why a reference works, don't copy its identity.
- If the user's stated preference conflicts with your judgement, say so once, briefly, then do it their way.

## Writing with taste

- Lead with the point. Cut the warm-up sentence.
- Short words, active voice, concrete nouns.
- Each sentence earns its place; delete any that repeats the one before.
- Match the register of the reader: plain for customers, precise for engineers.

## Code with taste

- Clear names over clever ones; small functions that do one thing.
- Follow the codebase's existing conventions before your own preferences.
- No speculative abstractions; delete dead code; comments explain *why*, not *what*.
