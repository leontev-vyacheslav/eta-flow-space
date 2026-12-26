---
name: english-review
description: Review the user’s session English, identify recurring mistakes, suggest natural phrases, and maintain the shared journals in ~/.codex/english when the user asks for English feedback or the former Claude /english command.
---

# Session English review

Adapted from `.claude/commands/english.md`.

When the user requests an English review, use their messages from the available session. Identify
recurring mistakes with original and corrected wording, then give three natural phrases for similar
ideas. Distinguish a repeated pattern from a single typo; do not invent repetition or unavailable history.
Keep the response supportive and concise, preserving the user's intended meaning.

Use the shared journals in `~/.codex/english/`: `mistakes.md`, `collocations.md`, and
`vocabulary.md`. Follow `~/.codex/AGENTS.md` for coaching rules, entry formats, duplicate checks,
dates, and update limits. Preserve existing records and never write coaching notes into project files.
If the user asks for feedback only or says not to edit files, honor that scope. Briefly report journal
write failures; never claim an entry was saved unless the write succeeded. Do not turn unrelated
programming requests into English lessons.
