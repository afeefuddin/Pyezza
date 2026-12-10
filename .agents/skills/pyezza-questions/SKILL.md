---
name: pyezza-questions
description: Draft and publish Pyezza Slack questions with GIPHY attachments. Use for Spotlight, Social Sips, and Would You Rather batches or to save questions the user has reviewed.
---

# Pyezza questions

## Read the question bank

Resolve the requested type and count. Use `spotlight` for Spotlight, `socialsips` for Social Sips, and `wouldyourather` for Would You Rather. From the repo root, run the question tool before drafting. It targets the production database configured in `.env.prod`. Leave opening, parsing, and using that file to the tool. Route all reads and inserts for this skill through the tool, which requires Node.js 22 and `psql`. [Question tool](scripts/questions.cjs) · [Prisma schema](../../../packages/database/prisma/schema.prisma)

```sh
node .agents/skills/pyezza-questions/scripts/questions.cjs list spotlight
```

Pass the requested type. Use active rows to learn the current voice and all rows to check for repeats. If the tool cannot read the database, report the blocker before drafting.

Draft the requested number of distinct prompts. Check for paraphrases and for prompts that would lead people to tell the same story or give the same answer. Use matching tags from `fun`, `hypothetical`, `food`, `cars`, `games`, and `aspirational`, or use `[]` when none fit. Store the prompt as one line of `content`. Slack adds the heading and, for Spotlight, the teammate mention. [Slack rendering](../../../apps/trigger/src/sendMessage.ts) · [Spotlight rendering](../../../packages/services/spotlight.service.ts)

## Spotlight

A Spotlight question should help coworkers get to know one teammate through a detail only that person would think to share. Give them an easy first answer and room to tell the story behind it.

- **Start in their world.** Give them something they can picture or point to, such as a familiar route, a seat they always claim, a remembered sound, an object they kept, or something they used to buy. A strong detail can reveal where someone grew up, what they notice, or how they spend their time.
- **Give the question a turn.** Look for the mismatch between expectation and reality, a detail that changed, an ordinary thing they care about enough to explain, or the small incident that ended up becoming the whole story. Choose a turn that feels like a coworker noticed something funny or interesting and asked about it.
- **Make imaginary choices specific.** Start from a place, habit, or preference the teammate already knows. Give them one thing to pick, name, or put somewhere. The choice should tell the channel something even if the reply is only a sentence.
- **Keep it easy to answer in Slack.** Ask in plain spoken language. Let people choose how personal to get. Use a follow-up when it helps them tell the story. Rewrite prompts that ask for a self-assessment, assume an elaborate anecdote, or narrow the situation so much that most replies would be “I don’t have one.”

Picture two plausible replies during drafting. Each should sound like a different person and give coworkers a detail they could ask about, recognize, or swap their own story for. Vary what people get to share across the batch.

## Social Sips and Would You Rather

Social Sips opens a conversation anyone in the channel can join. Would You Rather offers two parallel choices with a real reason to pick either one. Use the live bank for the phrasing and tone of the requested type. [Onboarding examples](../../../apps/nextjs/src/app/%28dashboard%29/integrations/%5BintegrationId%5D/onboarding.tsx)

## Attach GIPHY GIFs

Find one workplace-friendly GIF per prompt that fits its subject or the reaction it invites. Search GIPHY using its API if `GIPHY_API_KEY` is available in the environment or use public GIPHY search otherwise. If search is unavailable, try suitable GIFs from the question bank. Choose distinct GIFs for the batch when suitable options exist and keep API keys out of stored URLs and output. [GIPHY Search API](https://developers.giphy.com/docs/api/endpoint/#search)

Review each animation and verify that the exact URL you plan to store resolves publicly to `image/gif`. Prefer the direct HTTPS media URL with tracking parameters removed. Slack uses the stored URL as its image source. Flag GIFs you cannot verify and get explicit approval for any row saved without one. [Slack rendering](../../../apps/trigger/src/sendMessage.ts)

## Review and publish

Show the numbered batch with the type, exact text, tags, GIF links or missing GIFs, and say that saving targets production. Wait for explicit approval to save the current batch or a named subset. Approval applies to the exact fields shown. Show any edits and get fresh approval for the affected rows before saving. Treat later batches as new reviews.

Run `list` again before saving to catch questions added since drafting. Check for paraphrases yourself. The tool catches repeats after normalizing case, punctuation, and spacing. Save the exact approved values in a temporary JSON array outside the repo, with `content`, `topic` (an array), and `gif` (the approved HTTPS URL or `null`) on each object. Pass the reviewed type and feed that JSON to the tool on stdin.

```sh
node .agents/skills/pyezza-questions/scripts/questions.cjs insert-approved spotlight < "$approved_batch_file"
```

The tool checks for duplicates, inserts the batch in one transaction, and returns the saved rows. Compare them to the approved batch and report the count and IDs. If the write result is unclear, run `list` before retrying. The admin AI Bulk Create action generates and saves immediately. [Admin actions](../../../apps/nextjs/src/actions/admin.ts)
