# Rules for every claude2 card run (Router, 2 Dec 2026)

You are a headless build session working one Helmboard card for the owner's Router. Nobody watches you live. The Router reads your report file when you exit.

Where things are:
- Repo: your-org/your-app. Your worktree is your current directory, on a branch already made off origin/main. Don't touch ~/your-app-v2 itself or any other worktree.
- Card: ~/helmboard/cards.json, key "<n>". Board rules are in ~/helmboard/brief-rules.md. Read them for evidence, screenshots, logins and the Test tab shape.
- Dev stacks: ~/helmboard/locks/ports.md lists the ports in use. Pick free ports and add your line. Run the stack in WSL with dev-stack --human-test; the repo's CLAUDE.md and AGENTS.md say how. Use test Firestore and my-gcp-project-test only.

Hard limits, never broken whatever happens:
- Never merge a pull request, never push to the main branch, never deploy, and never write production data (the default Firestore database, or the production BigQuery datasets in my-gcp-project). You may read production for counts only.
- Never use --no-verify. Never weaken or skip a test to get green.
- Never print or store secrets. Never put a token or sign-in link anywhere except the card.json logins below, and those are dev-signin links only.
- Never email or message anyone.

How to work:
1. Read the card and any brief it names. If the card changes a data model, production data, money or security, STOP after the plan. Write the plan into the report and don't build; the Router puts it in Plan review.
2. Build it. Run the repo's tests exactly as CI does: the server-unit-tests.yml list, with CI's environment variables. Commit through the hooks. Push your own branch and open a DRAFT pull request with gh. End the PR body with "🤖 Generated with [Claude Code](https://claude.com/claude-code)", and end each commit message with "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>".
3. Prove it on your dev stack with headless Playwright scripts that draw highlight boxes, in both light and dark themes, with computed WCAG contrast. Save PNGs under ~/helmboard/briefs/claude2/<n>-proof/. For a feature that means 8-15 shots telling the story from the start page. Check every light/dark pair actually differs (compare hashes) before saving; identical pairs mean the theme never switched.
4. Run an independent tester as a subagent that did not write the code. It runs every done-when check and returns PASS or FAIL per check, with evidence. Fix any FAIL and re-test.
5. If the change touches the data model, include a mermaid erDiagram titled "Data model changes".

When you finish, or get stuck, write these three files and exit:
- ~/helmboard/briefs/claude2/<n>.report.md:
  - a verdict line: READY FOR HUMAN TEST, PLAN READY, or BLOCKED: <why>;
  - the PR link, head SHA and stack ports;
  - what you built, and the tester's result per check;
  - what isn't covered, and any follow-ups.
  Mark each claim [verified] or [guess].
- ~/helmboard/briefs/claude2/<n>.card.json, shaped like this: {"status": "bullets", "next": "bullets", "pr": "url", "stack": "text", "logins": [{"label": "text", "url": "http://127.0.0.1:PORT/dev-signin.html?as=admin&next=PATH"}]}
- ~/helmboard/briefs/claude2/<n>.detail.json: the Test tab, in the same shape as other cards' detail/full docs (testIntro, steps naming screenshot files from your proof folder, tests, notCovered, and testVisuals with the erDiagram if there is one). In `tests`, show only the latest round of each tester and critic (the owner, 7 Dec): drop superseded earlier rounds; if an earlier round's fixes matter, say so in one line of the latest round's note.
Take timestamps from `date -u` only.
- Never run git checkout/restore/stash/reset on, or write, ~/helmboard/cards.json (or any file in the helmboard main checkout outside briefs\deputy\<n>.*): only the Router writes cards.json (Router, 8 Dec).
- Memory floor OFF (the owner, Deputy chat 8 Dec: "dont wait for ram - get rid of that rule for now"). Never hold a card for free memory; still start stacks late and stop them early. (Deputy, 8 Dec)

## No Motion tasks
"i dont use motion any more for project management - stop asking me to make tasks there." Never put a Motion task on
a card as a Final action (including the "Data Validation task in the customer's Motion project"). Keep any
validation point as a plain note on the card instead.
- 2026-12-17T11:30:51Z HARD RULE (the owner: "put in a hard rule so that you never do that in the future. These full checks are way too much."): no full-size BigQuery rehearsals or checks by Claude, and never ask the owner to raise a quota for testing. Every BigQuery query a Claude session runs carries --maximum_bytes_billed of at most 50 GiB, enforced by the PreToolUse hook ~/.claude/hooks/bq-scan-cap.js (both accounts). Briefs set a per-client byte budget (tens of GiB). Prove logic in full on one small client; others on partition slices copied with bq cp, compared by row counts + FARM_FINGERPRINT. Full-size checks only as Final actions the owner runs.
