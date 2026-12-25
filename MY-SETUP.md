# How I set up my own Helmboard

This is how I run Helmboard day to day: what's in my private repo, what each part does, and how the sessions work together. You can copy all of it or none of it. If you haven't installed Helmboard yet, start with the [tutorial](TUTORIAL.md).

Every example here is made up. Some parts exist only in my own setup, and I mark those "mine only". You don't need them to start. To get one, describe it to your Router and ask it to build it.

**On this page:** [Two repos](#two-repos-one-public-one-private) · [What's in the board folder](#whats-in-the-board-folder) · [Who does what](#who-does-what) · [A card's journey](#a-cards-journey) · [The merge lane](#the-merge-lane) · [The board and its copy](#the-board-and-its-copy) · [The 15-minute check](#the-15-minute-check) · [The hooks](#the-hooks) · [Test sites and locks](#test-sites-and-locks) · [Publishing to the public repo](#publishing-to-the-public-repo) · [What I learned](#what-i-learned) · [Copy this setup](#copy-this-setup)

## Two repos: one public, one private

| | Public repo | My private repo |
|---|---|---|
| Holds | The skills, the hooks, the board page and the general rules | My cards, briefs, plans, test evidence, queues and my own rules |
| Who it's for | Anybody | Me |
| How it changes | A script copies a cleaned version from my live files | The Router commits as it works |

They're separate because a working board is private by nature, and tidying it up afterwards isn't a safe way to publish it. So the private repo is the working one, and only a short list of general files is ever copied out of it.

The private repo is my board folder, `~/helmboard`. The skills and hooks run from `~/.claude`, outside that folder, so the sync script also copies them into a `mirror/` folder there. That way their history is kept too.

## What's in the board folder

| File or folder | What it's for | Comes with Helmboard? |
|---|---|---|
| `cards.json` | A copy of every card on the board, by number. Only the Router writes it | Yes |
| `board.html` | The source of the board page | Yes |
| `changes.log` | One dated line for each change: a card moved, a rule added, a check run | Made as you go |
| `handover.md` | What a new Router needs to take over: what's running, what's waiting for me, what's decided but not done | Yes |
| `standing.md` | My standing instructions, dated and in my own words | Yes |
| `brief-rules.md` | Rules that every session is given with its task | Yes |
| `project-rules.md` | Rules for one project only. This never leaves the private repo | Optional |
| `lessons.md` | What went wrong once, and where the fix now lives | Yes |
| `check-prompt.md` | The exact text of the 15-minute check | Yes |
| `plan-fields.md` | The fields a card can have, and how the board draws them | Yes |
| `router.json`, `deputy.json` | Which session is the Router, which is the Deputy, and which worker holds which card | Yes; the second with a Deputy |
| `deputy.md` | The Deputy's own handover | With a Deputy |
| `briefs/` | One brief per card, then its report and its test evidence | Made as you go |
| `lane/` | One queue file per repo, the merge lane's rules, and the list of sessions the merge guard covers | Yes |
| `locks/` | Who is using which shared test account, and which test site is on which port | Yes |
| `mirror/` | Copies of the live skills and hooks | Mine only |
| `tools/` | Small scripts: check a card's fields, compare the board with its copy, save a worker's history, sync to the public repo | Two scripts: check a card's fields, and save a worker's history. The rest are mine only |
| `timers/` | A file that each background timer touches every minute, so a dead timer shows up | Mine only |
| `transcripts/` | Saved histories of cleared sessions. Never committed | With a Deputy |

**What never goes into git**, even in the private repo: transcripts, secrets of any kind, lock files, scratch folders and very large files. The supplied `.gitignore` catches the common ones, but it can't spot a secret inside an ordinary file, so look before you push. A private repo is still a copy on somebody else's computer.

After each commit in the main folder, a git hook pushes the private repo to its private remote, in the background. That's my backup. It's mine only: ask your Router to "push my board folder to its private remote after each commit".

## Who does what

```mermaid
flowchart TB
  me(["Me"])
  subgraph first["Main account"]
    router["Router<br>owns the board and the queues"]
    lane["Merge lane<br>one per repo"]
  end
  subgraph second["Second account, same computer"]
    deputy["Deputy<br>plans, briefs, checks"]
    workers["Pool of workers<br>one card each"]
    testers["Testers and critics<br>fresh for each check"]
  end
  me <--> router
  me <--> deputy
  deputy -- "short, fixed messages" --> router
  deputy --> workers
  workers --> testers
  testers -- "pass or fail, with evidence" --> deputy
  router --> lane
```

**The Router** is the only session that writes to the board. It makes cards, moves them, runs the queues and tells me what needs me. It builds nothing, so it's always free to answer. When it isn't working through the Deputy, it starts the build sessions itself.

**The Deputy** splits the work across two accounts. It runs on a second Claude account of mine on the same computer, using the same skills and the same board folder, and it does the planning, building and testing. It can't open the board, because the board is private to the main account. So it prepares complete files for each card, sends the Router a one-line message, and the Router copies them in. The messages have fixed shapes, so that they stay short and clear. An example:

```
NEW CARD: Tidy the login page | brief: briefs/deputy/login-page.md | goTo: Human test | for: me
UPDATE 1001: status Human test | files: briefs/deputy/1001.card.json, 1001.detail.json, 1001-proof/
NOTE 1001: waiting for #1002 to merge first
```

**The pool** is a set of idle sessions, each in its own git worktree (a separate copy of the repo's files, on its own branch). The Deputy starts the workers ahead of time, and gives each card to a free one by message. Before a worker takes a new card, its history is saved, then cleared, and the session is renamed after the card.

**Testers and critics** are fresh each time and never wrote the code. A tester runs every "done when" check and gives a pass or fail for each, with evidence. A critic reads the change looking for what's wrong with it. Neither one fixes anything. A fail goes back to the worker.

**Models.** Every session and helper runs on one model at medium effort unless I name another for a card. The setting is always given explicitly. Left out, a helper takes on whatever model started it, which can cost far more than the job needs.

## A card's journey

1. I say what I want. The Router makes a card with "done when" checks, written before any work starts.
2. A worker gets a brief. It has the goal, the area of the code, what was decided and ruled out, the checks, and how far the card may go.
3. Anything that changes a data model, live data, money or security stops for a plan first. The plan leads with a picture or diagram, and its questions are buttons on the card.
4. The worker builds on its own branch and proves the change by running it.
5. An independent tester and a critic check the work.
6. The card reaches **Human test** only with numbered steps, screenshots and a list of what was tested and what wasn't. I try it.
7. I say "ship it", and the merge lane takes over.
8. If there's a step only I can do, the card stops at **Final action needed**. It has the exact command, what it changes, how to check it and how to undo it.

I can skip the test stop for one card by saying so. That covers that card only. Anything I want to apply for longer goes into `standing.md` with its date, so nobody has to guess later whether it still holds.

## The merge lane

Sessions that merge for themselves get in each other's way. Two of them pick the same version number, or one merges over another's work. So nothing merges except through a lane.

There's one lane session per repo, and one queue file for each, for example `lane/todo-demo-queue.md`. Only the Router writes the queue. Each line carries the words I used to approve the ship. An example:

```
- [queued] #1001 | PR 102 | branch c1001-login-page | approved: "ready, ship" (2030-01-15T10:00Z) |
- [live] #1000 | PR 101 | branch c1000-dark-mode | approved: "looks good, ship" (2030-01-15T09:10Z) |
```

For the card at the top, the lane:

1. updates the branch from `main`, and checks that the card's own changes came through untouched
2. settles the shared things that only it may touch: the version number, the changelog's top entry and shared lists
3. waits for the repo's checks, then merges
4. watches the deploy and the test that runs after it

If the card is at fault, the lane sends it back to its session with the reason and moves on. If the deploy itself is broken and would fail for any card, the lane stops until that's fixed. When the queue is long, it can ship several approved cards as one release.

The lane never fixes a card's code, skips a test or makes a decision about behaviour.

## The board and its copy

The board is a private claude.ai artifact with a small database behind it. Each card has two records: a small one for the card's face, and a bigger one for what you see when you open it. The page is only a view. Pressing a button or dragging a card sends the Router a request, and the Router makes the change.

A change to a card touches up to four places in the same turn:

1. the card's record on the board
2. its detail record, if the plan, steps or evidence changed
3. `cards.json`, the copy in git
4. `changes.log`

Every board write names the version it last read. If something else changed the card in between, the write is refused, and the Router reads it again before retrying. A script compares every card on the board with `cards.json`, so a mismatch gets noticed. If the page were ever lost, the slim copy in git, the briefs and the log are what it would be rebuilt from.

**Button presses take more than one route.** The page sends the Router a chat message and also leaves a note in the board's own database, because a chat message doesn't always wake a session, above all from a phone. Repeats are skipped.

**Changes to the board page** are cards too. Each one works on its own copy, and they publish one at a time.

## The 15-minute check

A session tells you when it finishes. It doesn't tell you when it hangs, or when it wanders off. So a scheduled job wakes the Router every 15 minutes with the text in `check-prompt.md`. In short, it:

- compares every card's column with what its session, pull request and deploy show, and fixes any mismatch
- looks for stuck sessions: no activity for 10 minutes, or finished with no next step
- looks for drift: work the card didn't ask for, the same failed approach three times, a check quietly dropped, or a guess written as fact
- starts cards whose only blocker has now shipped
- stops test sites that nobody needs any more
- picks up button presses from the board
- checks how full the Router's own memory is

If all is well, it says so in one line. It may stop a session only when that session is about to do something that can't be undone.

The job lives inside the Router's session, so it ends if that session restarts. That's why every check writes a line to `changes.log`, and the Deputy watches for those lines. If they stop, it tells the Router.

**Memory.** A long session fills up, and the app then summarises it. So nothing important lives only in the chat. At about 60% full, the Router rewrites `handover.md` and asks me to run `/compact`, which shortens the chat to a summary. After that, a hook gives it the handover, the standing instructions, the queue and its own skill again.

## The hooks

A rule in a brief is a request. A hook is a check that runs every time. I started with rules, and any rule that got broken twice became a hook. These are the ones in my setup:

| Hook | When it runs | What it does |
|---|---|---|
| Merge guard | Before a shell command | Refuses a merge or a push to `main` from the Router or any session on its list, unless it's a merge lane |
| Cards check | When the Router tries to end its turn | Refuses while a card's column disagrees with the queue, a card in progress has no session, or a card is in Human test without checked steps |
| Memory refill | After a compaction, or when the session is reopened | Gives the Router its saved state |
| Browser block | Before a shell command | Refuses to open a desktop browser from the shell. Tests use one that runs without a window. This one covers every Claude Code session on the computer |
| Notification (mine only) | When a turn ends | Can play a sound when a session needs me |

The cards check and the memory refill act only in the Router's session. The merge guard covers only the sessions on its list, so a session I open myself isn't affected.

Hooks catch mistakes. They don't replace branch protection (your Git host's own lock on `main`), or the limits on what an account is allowed to do. Use those as well.

## Test sites and locks

A card with a screen gets its own running copy of the app, built from its branch, so I can try it before it ships. Several run at once, and that needs four habits:

- **A list of ports.** `locks/ports.md` has a line for each running site: the card, the session and the ports. A session picks ports nobody has listed, and removes the line when it stops the site.
- **Locks for shared things.** Sessions share test accounts. Before a session changes one, it creates a lock file with its card number and the time, using a command that fails if the file is already there. It puts everything back afterwards, then deletes the lock. Nobody deletes a lock that isn't theirs.
- **Test data only.** Give a test site made-up records, and make sure it can't email or charge anyone real.
- **A limit.** Only a few sites stay up at once, for the newest cards waiting for me. A site stops when its card moves on to shipping.

A card can have buttons that open its test site as a made-up person. Never put a password or a token on a card.

I also cap how many heavy jobs, such as browser tests, run at the same time. Without a cap, the sessions slow each other down until tests fail for no real reason.

## Publishing to the public repo

This script is mine only. You need it only if you publish your own version.

I change the live files, never the public copies. After each commit to the main board folder, a script runs in the background:

1. **Mirror.** It copies the live skills and hooks into `mirror/` and commits them to the private repo.
2. **Scrub.** It takes a fixed list of files and writes cleaned copies to a temporary folder. It swaps out names, links, ids, paths and addresses. A file that isn't on the list is never copied.
3. **Scan.** It searches the cleaned copies for patterns that look private, such as names, email addresses, ids, home paths and keys. One hit stops everything, and nothing is published.
4. **Copy and scan again.** It copies the files into the public repo's folder and scans the text of that whole folder, including the pages written by hand.
5. **Try the hooks.** It installs the published hooks in an empty home folder and checks that each one acts. A hook that can't find its files says nothing, so reading it isn't enough.
6. **Commit and push**, if anything changed.

The sync overwrites only the files on its list. Hand-written pages, such as the README and this one, live only in the public repo, so it leaves them alone.

A scan only finds what it has been told to look for, and it can't read pictures. So for anything new, I also have a fresh session read every line and look at every picture, and ask one question: would I mind a stranger seeing this?

## What I learned

- **One writer for each thing.** One session writes the board, one merges, and one works on any given set of files. Most early trouble came from two.
- **A rule broken twice becomes a check.** Repeating an instruction more firmly doesn't work. A hook or a test does.
- **"Done" needs evidence.** Ask what was run, where and when. A report that says "should work" is a guess.
- **Never let the builder be the only tester.** A fresh session with no stake in the work finds what the builder explained away.
- **Read the whole test result.** The last few lines can look fine when something failed further up. Record the exit code.
- **Take times from the clock.** A model asked for the time will make one up. Run a command.
- **Put questions on the card, as buttons.** A question in the middle of a long chat gets missed.
- **Write approvals down word for word.** "Yes to this card" and "yes to cards like this" are different permissions.
- **Clean up as you go.** Idle test sites, old worktrees and finished sessions pile up quickly.

## Copy this setup

Start small, and add a part when you feel the need for it.

1. Follow the [tutorial](TUTORIAL.md) and ship one card.
2. Ask the Router to back up `~/helmboard` to a **private** repo of your own. Before the first push, look through `git status` and the list of files. An older board folder may be missing some lines from `.gitignore`: `transcripts/` should be there.
3. Turn on branch protection for `main` on your Git host, if your plan has it.
4. Put your lasting preferences in `standing.md`. Say "remember this as a standing instruction", and check how it's worded.
5. Add project rules as things go wrong: "Write that down so the next session knows."
6. When you want to split the work across two accounts, start the Deputy on the second one with `/helmboard-deputy`. See [A Deputy on a second account](README.md#a-deputy-on-a-second-account).
7. When a rule gets broken twice, say: "Make that a hook."

If you publish your own version, keep your private board out of it. Publish from a fixed list of files, scan what comes out, and read it yourself before the first push.
