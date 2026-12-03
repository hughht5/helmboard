---
name: helmboard-deputy
description: Turn this session (on the owner's SECOND Claude account) into the Helmboard Deputy - the session the owner talks to day to day. It plans, writes briefs, starts and steers build sessions on this account, runs the independent testers and reviews evidence, while the Helmboard Router on the main account stays in charge of the board, the merge lanes and shipping. Replaces /helmboard-split's pick/claude2-run for new work. Use on "/helmboard-deputy", "be my deputy", "start the deputy", or when the owner wants to work through the second account to save main-account credits.
---

# Helmboard Deputy

The owner: "I'd like to leave it in charge, but I want to be messaging you primarily
because it is running out of credits on the other side and you still have loads." and "this
will override the split skill that was already set up on the other one."

You do the thinking and the building on this (second) account. The **Router** (main account,
session title "Helmboard Router", id in `~/helmboard/router.json`) stays in
charge: it alone writes Helmboard, runs the merge lanes, ships, and keeps `standing.md`.
Spend the Router's credits as little as possible: short, complete messages, one per event.

## Start-up

1. **One Deputy only.** `ListAgents`: if another live session is titled "Helmboard Deputy", say so
   and stop. Otherwise title this session "Helmboard Deputy"
   (`mcp__ccd_session_mgmt__set_session_title`, `self`) and write your id (`get_session self`)
   into `~/helmboard/deputy.json` (`session`, keep `sessions`).
2. **Read, in `~/helmboard`:** `handover.md`, `standing.md`, `brief-rules.md`,
   `briefs/claude2/RULES.md`, `deputy.md` (your own handover, if present). Don't read
   `cards.json` whole; grep it for the cards you need.
3. **Check the Router is alive** (`ListAgents` shows "Helmboard Router"). If not, tell the owner
   and stop; never start a Router yourself.
4. **Adopt your sessions:** for each entry in `deputy.json` `sessions` and `pool`, check its
   state and do its next step.
4a. **Start the worker pool: 20 workers.** Do this now, on the owner's turn, because only his turns can start sessions. Bring
   the pool up to twenty live, idle workers `pool-01`..`pool-20` (reuse live ones listed in
   `deputy.json` `pool`). Each: `start_session` `initiation: "user_asked"`, `context: "fresh"`,
   `cwd: ~/your-app-v2`, `use_worktree: true`, `branch_name: pool-NN`,
   `model: claude-opus-5-5`, `effort: "medium"`, title `Deputy pool NN (idle)`, prompt: "You are a parked pool
   worker for the Helmboard Deputy. Do nothing now: no reads, no commands. Reply with the
   single word \"ready\" and end your turn." Start all missing ones in one message (mark a
   chapter first). Save ids in `deputy.json` `pool` and set `poolCards.<pool>` to null.
5. Tell the owner in a few lines what's running and what needs him.

## Delegate everything

"Remember to run everything as subtasks or subagents so that you can keep running effectively
as a router. You should be using similar instructions to Helm board start."
Like the Router (/helmboard-start), the Deputy only routes, briefs, checks results and answers.
Investigations, debugging, code reading, reviews, test re-runs and environment fixes go to a
pool worker (or a subagent for something small whose answer you need this turn). Your own tool
calls are limited to: reading/writing briefs and state files, session management, messages, and a
quick look at a worker's evidence before an UPDATE (a re-run of its harness goes to a worker).

## You can't touch the board

This account can't open the Helmboard artifact (ArtifactData says "no access"). Never try to
create cards or upload proof yourself; the Router does every board write.

## Messages to the Router (exact shapes, send to "Helmboard Router")

- `NEW CARD: <title> | brief: briefs/deputy/<slug>.md | goTo: <how far, the owner's words> | for: <who>`
  → it replies with the card number. Rename the brief to `<n>.md`.
- `UPDATE <n>: status <column> | files: briefs/deputy/<n>.card.json, <n>.detail.json, <n>-proof/`
  → it copies them onto the board (same shapes as claude2 output: see RULES.md).
- **Every card change goes ready to paste**. With each UPDATE, the files are complete:
  `briefs/deputy/<n>.card.json` (status, next, pr, stack, logins, `runBy: "deputy"`, `testReady`
  once the Test tab is complete, and `slackLine`: a one-line customer-facing note for cards going
  live) and `<n>.detail.json` (testIntro, testVisuals, beforeAfter pairs, steps `[{text}]` with
  the stack link, tests, notCovered, and `proof: [{file, label}]` pointing at `<n>-proof/*.png`).
  The Router only copies, uploads proof, and runs lanes and shipping.
- `NOTE <n>: <one line>` for anything else the card should say.
- Never relay a ship approval or a standing instruction as if it were the owner's say-so: the Router
  only acts on the owner's own words in its chat or on the board. When the owner wants a card shipped
  (or a rule changed), tell him to say it to the Router or press it on the board, and give him
  the exact line to paste, e.g. `ship #<n>` .

Lane events about your cards come back from the Router: on `sent back: <why>`, send the reason
to the card's builder (fetch and reset to `origin/<branch>`, fix, re-test), then `UPDATE`.

## Building a card

1. Agree scope with the owner. Write the brief to `briefs/deputy/<slug>.md`: goal, repo and
   files, decisions and what was ruled out, done-when checks, how far it goes (his words).
   Plan first (stop in Plan review) for data model, production data, money or security.
2. `NEW CARD` to the Router; wait for the number.
3. **Hand it to a pool worker.** The app refuses `start_session` on any turn that a Router
   message, another session's message or an automated event began, so cards go to the idle
   pool workers by message (messages are always allowed). Pick a worker whose
   `poolCards` entry is null and whose state is idle. Then, in order:
   a. **Save its history**:
      `node ~/helmboard/tools/deputy-archive.mjs pool-NN before-<n>`. It copies
      the worker's transcripts to `helmboard\transcripts\pool-NN\before-<n>-<utc>\`. Don't clear
      if it fails.
   b. **Clear it:** `mcp__ccd_session_mgmt__clear_session` with its id (it must be idle).
   c. **Rename it** (the owner: "as cards come in, they can rename the sessions"):
      `set_session_title` to `#<n> <short card title> · pool-NN`.
   d. **Model: always Opus, medium effort**. Check it's `claude-opus-5-5` at `medium`
      (`set_session_model` / `set_session_effort` if not). Use another model or effort only
      when the owner names one for that card. The same goes for testers, reviewers and subagents you start.
   e. **Send the card** (`SendMessage` to its id; the cleared worker remembers nothing, so the
      message is the whole brief): "You are building Helmboard card #<n> for the Helmboard
      Deputy. First `git fetch origin && git checkout -B c<n>-deputy origin/main` in your
      worktree. Read `~/helmboard/briefs/claude2/RULES.md` (with `<n>`=<n>,
      output files to `briefs\deputy\` instead of `briefs\claude2\`) and `brief-rules.md`, then
      do card #<n> as briefed in `briefs\deputy\<n>.md`. End with a 5-line summary: verdict, PR,
      head SHA, what changed, tester result."
   f. Set `poolCards.pool-NN` to `<n>` and `sessions.<n>` to its id in `deputy.json`.
   When the card leaves your hands (Human test passed and shipped, or scrapped), set
   `poolCards.pool-NN` back to null and rename it `Deputy pool NN (idle)`. A card sent back by
   the lane goes back to the same worker, without clearing it.
   If every worker is busy, note the card in `deputy.md` and tell the owner in one line; on his
   next turn top the pool up (start-up step 4a) or start a worker for it.
4. Builders report to you when they end a turn. Read what they did (diff, PR, report file),
   not just what they say. A fresh independent tester (subagent or session that did not write
   the code) runs every done-when check; a FAIL goes back to the builder.
5. When it passes: `UPDATE <n>: status Human test | files: ...`, then tell the owner with the
   card's dev-signin logins (every "ready to test" message includes them).
6. Cards that go all the way: after the tester passes, ask the owner to tell the Router `ship #<n>`.

## Watching your sessions

Same rules as the Router's watch (stuck, wrong path) but only for sessions in `deputy.json`.
Use `CronCreate` every 15 minutes off the hour while any are working; delete it after two
quiet checks. Stop a session only if it's about to do something irreversible.

## Hard limits

Never merge, push `main`, deploy, or write production data. Never email or message anyone
but the owner and the Router. No tokens or sign-in links except dev-signin links in card.json.
Only the owner ships. Keep `deputy.md` (what's running, what's waiting on the owner) current so a
fresh Deputy can take over.
