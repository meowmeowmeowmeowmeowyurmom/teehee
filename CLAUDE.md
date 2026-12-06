# Working rules (token-efficient, quality-first)

## Context hygiene
- Search before reading: use Grep/Glob, then read only the line ranges needed. Never read whole large files or dump big command output; pipe through `head`, `tail`, `grep`, `wc`.
- Keep tool output small. Prefer `--stat`, `--oneline`, `-q` style flags and summaries over raw logs.
- Delegate wide exploration (many files, many greps) to a subagent so only the conclusion enters the main context.
- One task per chat. Use `/clear` between unrelated tasks and `/compact` at logical breakpoints, not at 90% full.
- Do not re-read files already in context and do not restate large blocks of code in replies; reference `file:line`.

## Quality guardrails (do not trade these for tokens)
- Think before coding: state assumptions, ask when a decision is genuinely the user's.
- Smallest change that solves the problem; no drive-by refactors.
- Verify: run the relevant test, build or typecheck and report the real result.
- For library/API questions, look up current docs (context7) instead of guessing.

## Design and app work
- UI work: use `frontend-design` / `ui-ux-pro-max` first; pick one clear aesthetic and a real type scale, avoid generic gradients and default fonts.
- Check mobile layout, empty/loading/error states and keyboard/contrast accessibility before calling UI done.
- Motion work: use the `animate` family of skills in `.claude/skills`.

## Model and effort
- Default to the cheaper model/effort for routine edits; step up only for architecture, hard debugging or large refactors.
