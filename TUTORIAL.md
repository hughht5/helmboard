# Your first card, from nothing to shipped

This takes you from an empty machine to one small change, built, tested and merged by Helmboard. You need to have used Claude Code before. You don't need to know anything about Helmboard.

Everything in this tutorial is an example: the `todo-demo` repo, its cards and their numbers are made up. The Router writes its own replies, so yours will be worded differently from the ones here.

**On this page:** [How it fits together](#how-it-fits-together) · [1. Install](#1-install) · [2. Make a practice repo](#2-make-a-practice-repo) · [3. Start the Router](#3-start-the-router) · [4. Your first card](#4-your-first-card) · [5. Test it](#5-test-it) · [6. Ship it](#6-ship-it) · [7. A card with a plan and a question](#7-a-card-with-a-plan-and-a-question) · [What the columns mean](#what-the-columns-mean) · [On your phone](#on-your-phone) · [A second repo](#a-second-repo) · [When something looks stuck](#when-something-looks-stuck) · [Clean up](#clean-up)

## How it fits together

- **The Router** is one Claude Code session that you talk to. It builds nothing itself. It hands out work and checks it.
- **A card** is one task. Each card gets its own session, on its own branch, in its own git worktree (a separate copy of the repo's files).
- **The board** is a private web page that shows every card and the ones that need you.
- **The merge lane** is one session per repo that merges finished cards, one at a time.

You do three things: say what you want, answer questions, and say "ship it".

Each card runs several sessions, so it uses more of your Claude plan than a single chat. Start with one card.

## 1. Install

You need:

- the Claude desktop app, with Claude Code, on macOS or Windows
- a claude.ai account that can publish artifacts (the board is one)
- `git`, Node.js and GitHub's `gh` command

If one of those three tools is missing, the installer offers to add it for you.

Open a Claude Code session in the desktop app and paste:

```
Install https://github.com/hughht5/helmboard
```

Claude follows [INSTALL.md](INSTALL.md). It asks before installing any missing tool. It may also ask you to sign in to GitHub yourself by running this in a terminal:

```
gh auth login
```

**What you should see:** a short message saying what was installed, then "Open a new Claude Code session and send /helmboard-start."

**What's now on your machine:**

| Where | What |
|---|---|
| `~/.claude/skills/` | the Helmboard skills |
| `~/.claude/hooks/helmboard/` and an entry in `~/.claude/settings.json` | the hooks: small checks that run at set moments |
| `~/helmboard` | your board folder: your cards and your rules, in a git repo of its own |

`~` means your home folder. The installer commits what's in it, and offers to back up `~/helmboard` to a private GitHub repo of yours. You can say no now and ask for it later.

## 2. Make a practice repo

Use a throwaway repo the first time. Open a new terminal, so it finds any tool that was just installed, and run these one at a time. They work in PowerShell and in a macOS terminal:

```
cd ~
```
```
mkdir todo-demo
```
```
cd todo-demo
```
```
git init -b main
```
```
git commit --allow-empty -m "Start"
```
```
gh repo create todo-demo --private --source . --push
```

**What you should see:** `gh` prints the address of a new private repo on your GitHub account.

If git says "Please tell me who you are", run the two `git config` commands it shows, with your own details, then the commit again.

## 3. Start the Router

Open a **new** Claude Code session in the desktop app. Skills load when a session starts, so the one you installed from won't do. Choose your `helmboard` folder as its folder, and send:

```
/helmboard-start
```

**What you should see:**

1. The session is renamed "Helmboard Router".
2. The first time, it publishes the board as a private page and opens it beside the chat. It's empty.
3. It says in a few lines what needs you. Today that's nothing.

Then do two things:

- **Let the board reach the Router.** Copy the board's link into the chat and add "watch it". Now a button you press on the board wakes the Router.
- **Tell it about your repo:** "My repo is in ~/todo-demo. It has no tests, CI or deploy yet, so a merge to main counts as live."

Keep this session open. It is your Router from now on. Closing the app stops the work. When you open it again, go back to this session and say "carry on, and check your timer is running".

<p align="center"><img src="docs/desktop-app.png" alt="The desktop app: sessions on the left, the Router chat in the middle, the board on the right" width="900"></p>

*An example with a busier board: sessions on the left, the Router in the middle, the board on the right. This one uses the Graffiti style. You can choose another from the Style menu.*

## 4. Your first card

Say what you want in plain words. Say what "done" looks like, too:

> In todo-demo, make a one-page to-do list in index.html. I can add an item and tick it off. No frameworks. Done when it works by opening the file in a browser.

**What you should see:**

1. The Router replies with a card number, for example `#1001`. New boards start at 1001.
2. The card appears on the board in **In progress**, or in **Planning** first if the Router wants a plan.
3. A new session named after the card appears in the sidebar. You can open it and watch, but you don't need to.
4. A second new session, the repo's merge lane, may appear too. It does nothing until you ship something. If the Router offers to show it in a split window, you can say no.

If the app asks whether to trust the `todo-demo` folder, that's the card's session starting in it. Say yes to a folder you made.

If the Router says it can't start a session, reply "go". The app only lets one session start another on a message you typed yourself.

**Meanwhile:** the card's session builds the page and opens a pull request. Then a separate tester, which didn't write the code, tries each "done when" point. A failed check goes back to the builder without troubling you.

## 5. Test it

When the checks pass, the card moves to **Human test** and the Router tells you.

Open the card and look at its **Test** tab. You should see:

- what changed and why, in a few lines
- numbered steps to follow, each with what you should see
- screenshots, and what the tester already checked

The first step says which file or link to open. Your own `todo-demo` folder won't have the page until it ships.

Follow the steps yourself. Then choose:

| If | Press on the card | Or say to the Router |
|---|---|---|
| Something's wrong | Write what's wrong in the box, then **Send back** | "Send #1001 back: ticking an item doesn't stick" |
| It's right | **Ship it**. On the small card it asks you to confirm | "Ship #1001" |

A card you send back returns to **In progress**. It comes back to you with new steps and new evidence.

<p align="center"><img src="docs/board.png" alt="An example board with cards in Backlog, Blocked, Planning, Plan review, In progress and Human test" width="900"></p>

*An example of a busy board. The columns marked "Stuck" or "Needs you" are the ones to look at. Some of the sample cards show problems, such as a failed test. Yours also has an Ideas column on the left.*

## 6. Ship it

Nothing merges until you say so. When you do:

1. The card moves to **Ship it** and joins the queue for its repo.
2. The merge lane updates the branch from `main`, waits for the repo's checks if it has any, and merges the pull request.
3. If your repo deploys when `main` changes, the lane watches the deploy to the end.
4. The card moves to **Deploy complete**.

If the lane isn't running yet, the Router may ask you to say "go" to start it.

**Check it yourself:** in your terminal, in `todo-demo`, run

```
git pull
```

Open `index.html`. That's your first shipped card. Press **Archive** on it, then confirm. The card moves to **Done**. That column is hidden until you press **Show Done**.

If a deploy fails because of the card, the lane reverts that card and sends it back to its session. The next card carries on.

## 7. A card with a plan and a question

Bigger or riskier work gets a plan before any code. You can also ask for one:

> In todo-demo, keep my to-dos when I close the page. Plan first, and ask me where they should be kept.

**What you should see:** the card stops in **Plan review** (or **Blocked**, if it can't be planned without your answer) with a "Question for you" label. Open it. The **Plan** tab shows what will change, what could go wrong and how to undo it. The question has a button for each answer, usually with a recommended one. An example:

> **Where should to-dos be kept?**
> `In this browser (recommended)` · `In a file I download`

Press an answer, or type your own and press **Send answer**. Then press **Approve plan**, or **Send back** with what to change. The card moves to **In progress** and carries on as before.

Three ways to say how far a card goes:

| Say | What happens |
|---|---|
| nothing | It's built and tested, then waits for you in Human test |
| "plan first" | It also waits for you in Plan review |
| "take it all the way" | It's built, tested, merged and deployed without stopping. It still won't ship if a test fails. This covers that card only |

## What the columns mean

| Column | What it means | Yours to do |
|---|---|---|
| Ideas | Parked ideas. Nothing here starts by itself | Move a card out when you want it |
| Backlog | Agreed, not started | Nothing |
| Blocked | Can't go on. The card says what it needs | Answer it, if it's asking you |
| Planning | A plan is being written | Nothing |
| **Plan review** | The plan is ready | **Answer, approve or send back** |
| In progress | Being built, tested or fixed | Nothing |
| **Human test** | Built, and passed its checks | **Try it, then ship it or send it back** |
| Ship it | In the merge queue | Nothing |
| **Final action needed** | Live, with one step only you can do | **Do the step, then press Done** |
| Deploy complete | Live | Archive it when you like |
| Done | Finished | Nothing |

You can drag a card to another column. That sends the Router a request, and the Router moves it. Dragging to **Ship it** counts as saying "ship it", so take care with that one. For the same reason, never share the board: anyone who can use it can approve a ship.

To see only the cards that need you, press **Needs me** above the board. On a phone or in a narrow window, press **Filters** first.

## On your phone

<img src="docs/phone.png" alt="An example board at phone width, showing one column" width="220" align="right">

1. On your computer, leave the desktop app open, the Router session running, and the computer awake.
2. On your phone, open the board's link, signed in to the same claude.ai account.
3. Swipe, or tap a column's name, to change column. Columns waiting for you are marked "you".
4. Tap a card to answer its question, approve its plan or ship it.
5. The styles and filters are behind the **Filters** button. The picture shows them open.

The work happens on your computer. The phone only shows it and sends your answers. If the Router isn't told at once, it picks a tap up at its next check, within 15 minutes. If it still hasn't, say the same thing in the Router's chat.

<br clear="right">

## A second repo

Tell the Router:

> Work in my other repo too: ~/notes-demo. It has tests you run with `npm test`.

Its cards go on the same board, and you can filter by repo. Each repo has its own merge lane, so a slow release in one doesn't hold up the other.

If you're already working something out in another Claude Code session, say "tell the router" there. It hands the task over with a full brief, and the Router makes the card.

## When something looks stuck

While work is running, the Router checks every 15 minutes for sessions that have stopped or drifted from their card. So first, give it one check. Then:

| What you see | Say to the Router |
|---|---|
| A card hasn't moved for a while | "What's stuck, and why?" |
| The board doesn't match what happened | "The board looks out of date. Check every card and fix it." |
| You pressed a button and nothing happened | "Check the board for anything I've pressed." Or say it in the chat: that counts just the same |
| No checks seem to be running | "Is your 15-minute check on? Start it if not." It also ends by itself after 7 days |
| "Say go to start…" | "go" |
| The Router's session has gone | Open a new session and send `/helmboard-start`. It reads its state back from `~/helmboard`. Then paste the board's link again and say "watch it" |
| The Router seems to have forgotten something | "Read your handover and the board again, then tell me what needs me." |
| A session is going the wrong way | "Stop #1001 and tell me what it has done." |

Keep only one Router open. If you open a second, it should tell you and stop.

## Clean up

When you've finished with the practice repo, tell the Router:

> Archive the todo-demo cards and stop its sessions and merge lane.

Then delete the folder, and delete the GitHub repo from its Settings page. Your board stays ready for real work.

**Next:** the [README](README.md) lists what you can change by asking. [MY-SETUP.md](MY-SETUP.md) shows how a board that's used all day is set up. [ADAPTING.md](ADAPTING.md) is for working without GitHub.
