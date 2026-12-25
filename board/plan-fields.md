# Plan tab fields

What Helmboard's Plan tab and subagents strip read, and where each field lives. Every field is optional: the page leaves a block out when its data is missing. The page only reads these; the Router writes them.

Agreed with the Router on 18 Nov 2026 (card #1006). The code that reads them is `drawPlan`, `drawAgents` and `questionControls` in `board.html`.

## Text marking

Most text fields accept three light marks. Anything else is shown as plain text.

| Write | Shows as |
|---|---|
| `{words}` | stressed, in green |
| `~words~` | struck through |
| `` `words` `` | code |

## On the card row (`cards/<n>`)

| Field | Shape | Used for |
|---|---|---|
| `agents` | `{ critic: "passed", tester: "failed", ... }` | The subagents strip. `passed`, `fixed` and `reproduced` show a tick; any other result shows a warning. |
| `question` | one question object, or a list of them | The Decisions block on the Plan tab, the band above the other tabs, the "Question for you" chip on the card face, and the Needs me filter. |

A question object:

| Field | Shape | Notes |
|---|---|---|
| `text` | string, required | The question. A question with no `text` is ignored. |
| `options` | `[ { key, label, detail? } ]` | One button per option. |
| `askedAt` | ISO time | Shown as "asked …". |
| `kind` | string | A short tag such as "Scope". Also used in the answer message. |
| `points` | `[ { text, no? } ]` or `[ string ]` | Bullet points under the question. `no: true` shows a cross, otherwise a tick. |
| `recommended` | an option's `key` | That option is outlined and marked "Recommended". |

What a click sends (through the comment sent to Claude):

- One question: `Card #<n>: answer to the question: <key> (<label>)`, plus any typed text.
- Several: `Card #<n>: answer to question <i> of <k> (<kind, or the question's first six words>): <key> (<label>)`, plus any typed text.
- "Send answer" sends the typed text alone, with the same lead.

The page never clears `question`. Remove the field (or the entry) when you have acted, and the block goes on the next snapshot.

`actions` (card #1033): the final steps the owner does himself after a card is live. Shown only on a card in the
**Final action needed** column (it was "Email customer"; rows still saying "Email customer" show in this column).
A list of action objects:

| Field | Shape | Notes |
|---|---|---|
| `kind` | `"email"` \| `"prod"` \| `"switch"` \| `"other"` | Sets the coloured label: Email, Run in production, Flip a setting, Other step. Anything else reads as `other`. |
| `title` | string | Headline of the action. |
| `detail` | string | Plain text under the headline. |
| `email` | `{ to, subject, body }` | `email` kind: To / Subject / Body, a Copy button each. |
| `commands` | `[ string ]` (or one string) | `prod` kind: each command in a monospace box with Copy. |
| `expect` | string | `prod` kind: "What you should see". |
| `setting`, `where`, `undo` | strings | `switch` kind: the setting's name, where to change it, how to undo it. |
| `done` | boolean | Set it when the Router has recorded the step as done. Shows a tick. |

Every field is plain text: line breaks kept, never read as HTML. Each action has a **Done** button that sends
`Card #<n>: action <k> done.` (k counts from 1, in list order) through the same comment path as the owner's other words;
the Router then sets `done: true` on that action. When every action is done the tile shows "All done" and the full
view says the card can be archived. The per-card Archive button stays on the tile and in the full view and sends
`Card #<n>: archive.`

Back-compat (card #1428): a card with no `actions` but a `finalActions` list (older rows) shows that list as its steps, read
into the same shape: `owner` is who does it, `status: "done"` is `done: true` (`"later"` shows "Later"), `what` and
`markdown` are the text, `command` is one command, plain strings are titles. **On such a card "action k" counts
`finalActions`**: the Router sets `done: true` (or `status: "done"`) on `finalActions[k-1]`, never adds an `actions` list.
When a card has both, `actions` are the steps and `finalActions` show below them, read only (tell the Router in chat).

Steps view and Final tab (card #1428): a **Steps view** button at the top of Final action needed opens every card in that
column side by side, each card's steps as a metro line (status, kind, who, detail, why, commands with Copy, expect, undo).
Every card with steps also has a **Final** tab in its full view, drawn by the same code, and opening first in Final action
needed (its old steps block above the tabs is then left out, so each step has one Done). A stop's tick sends the same
`Card #<n>: action <k> done.` An action may carry `who` (else `owner`, else "The owner"), `why`, `undo` and `pr`.

Back-compat: a card with no `actions` but an `email` `{ to, subject, body }` (card #1030) shows as one email action.
With neither, the block says "Steps coming from the Router". There is no send or run button: The owner does each step
himself, or tells the Router in chat that it may.

Columns after Ship it: **Deploy complete** → **Final action needed** (only cards with a step for the owner) → **Done**.

## On the detail row (`cards/<n>/detail/full`)

| Field | Shape | Used for |
|---|---|---|
| `agentNotes` | `{ critic: "Passed, 8 notes", tester: "After the build" }` | One short line per subagent on the strip. A name here that is not in the card's `agents` shows as not run yet. |
| `plan` | object, below | The Plan tab. |
| `tests` | `[ { who, scenario, result, note?, evidence?, fix? } ]` | The Test tab's "Already tested" block (card #1062), below. |
| `notCovered` | `[ string ]` | The "Not covered" list at the end of "Already tested". |
| `testIntro` | string, or `[ string ]` | "What you're testing" at the top of the Test tab (card #1085), below. |
| `testVisuals` | `[ widget ]` | Diagrams, flows and images under the intro. |
| `beforeAfter` | `[ { label, before: { url, text }, after: { url, text } } ]` | "Before and after" pairs. |

Existing detail fields the Plan tab also uses: `summary` (last fold, and the fallback headline), `doneWhen` (the fallback headline, or the Done when sentence), `checks` / `results` (the Done when list and meter), `next` (the Next step callout, unless it starts "HOW TO TEST").

### `tests` and `notCovered` (card #1062)

What the tester, critic, reviewer and CI actually checked, so the Test tab shows more than "passed". The Router writes it at every hand-over from the tester's and critic's reports. Not backfilled: a card without it shows the older checks and Test runs blocks instead.

| Field | Shape | Notes |
|---|---|---|
| `who` | `"tester"` \| `"critic"` \| `"reviewer"` \| `"reproducer"` \| `"ci"` | The group. Shown in that order; any other word makes its own group at the end. |
| `scenario` | string | What was tried, in a line. |
| `result` | `"pass"` \| `"fail"` \| `"fixed"` \| `"unclear"` \| `"skipped"` | The pill. `pass` and `fixed` count as passed. |
| `note` | string | What was seen. |
| `evidence` | string | A path or an `https://` link (links open in a new tab). |
| `fix` | string | Critic or tester finding: what was changed to fix it. Shown as "Fixed: …". |

`notCovered` lists what nobody tested, one line each. All text is plain, never HTML.

The Tested / Reviewed chips on a card face, the Tester pill in the card header and the subagents strip open the Test tab at that group. The "Plan critiqued" chip (Planning / Plan review cards) opens the Plan tab instead: `tests` holds checks of the built work, not the plan critique.

On a rerun, replace that `who`'s rows with the latest report (keep a fixed finding as one row with `result: "fixed"` and `fix`), so the count stays true.

### `testIntro`, `testVisuals` and `beforeAfter` (card #1085)

The Test tab explains what the owner is testing before the steps. In order it shows: "What you're testing" (the intro, then the visuals), "Before and after", "Your test" (the steps), then "Already tested". On a laptop, a card with screenshots keeps them on the left and shows all of this on the right, with a "Jump to the steps" button at the top; a card without screenshots shows the explainer on the left and the steps on the right. On a phone it is one column in that order. A card with none of the three fields shows a "See the plan" button there instead, and the rest of the tab is as before.

- `testIntro`: two to four lines on what changed and why, taken from the plan. A markdown string (the safe subset the `markdown` widget uses: paragraphs, lists, **bold**, *italic*, `code`, https links), or a list of strings shown as one paragraph each (a leading `- ` is dropped).
- `testVisuals`: a list of Plan tab widgets (see "Widgets" below), drawn by the same code. Only these types: `picture`, `diagram` (mermaid or svg), `image`, `callout`, `markdown`, `table`, `metrics`, `chart`. Others are skipped. An `image` must be one of this artifact's uploads (`/_blob/<id>`).
- `beforeAfter`: one entry per change. `label` names it. `before` and `after` are each a markdown string, or `{ url, text }` with an image `url` and/or markdown `text`. An optional `proof` (an image url) on the pair shows under it, full width. Pairs sit side by side and stack when their column is under about 520px wide (always on a phone). Images zoom like the evidence shots.

Image URLs must be this artifact's own uploads, exactly `/_blob/` plus 32 lowercase hex characters, as in `proof`. Any other URL (https, data:, another host) is dropped. All text is plain text, never HTML. Links (in `markdown` widgets) are https only.

Example:

```json
{
  "testIntro": ["The Test tab now says what the tester and critic checked.", "Before, it only said 'passed'."],
  "testVisuals": [{ "type": "diagram", "title": "Where the list comes from", "mermaid": "flowchart LR\n T[Tester report] --> R[Router] --> D[detail/full tests] --> B[Test tab]" }],
  "beforeAfter": [{ "label": "Test tab of a passed card", "before": { "url": "/_blob/<id>", "text": "Only 'Tester passed'." }, "after": { "url": "/_blob/<id>", "text": "Each scenario with its result." } }]
}
```

### `plan`

| Field | Shape | Block |
|---|---|---|
| `goal` | string | The headline. Without it the page uses `doneWhen` when it says something of its own, else the first sentence of `summary`. |
| `picture` | `{ title, lanes: [lane] }` | The Today/After picture. Drawn only when this exists. |
| `parts` | `[ { n, title, size?, text?, waits?, stage? } ]` | Part cards on the timeline, and the coloured `#n` chips everywhere. |
| `ships` | `[ { label?, title, text?, parts: [n] } ]` | Stops on the timeline, in ship order. |
| `start` | `{ label?, title, text? }` | First stop. `label` defaults to "Now". |
| `end` | `{ label?, title, text? }` | Last stop. `label` defaults to "Done". |
| `risks` | `[ { risk, cover } ]` | "What could go wrong → what covers it". |
| `undo` | `[ { parts?: [n], text } ]` | The Undo box. |
| `undoNote` | string | Footer of the Undo box. |
| `outOfScope` | `[ { name, note? } ]` or `[ string ]` | "Not in this card". |
| `folds` | `[ { title, note?, items? \| pairs? \| text? } ]` | Folded detail. `items` is a numbered list of strings, `pairs` is `[ [label, value] ]`, `text` is plain text. |

A lane: `{ when, note?, tone, steps: [step], arrows: [string] }`.

- `tone` is `"bad"` (red, the Today lane) or `"good"` (green, the After lane).
- `arrows[i]` is the label between `steps[i]` and `steps[i + 1]`.
- A step: `{ who, title, text?, part?, hot?, gates? }`. `hot: true` outlines the step in the lane's colour. `part` shows that part's chip.
- A gate: `{ text, tone, part? }`. `tone` is `"no"` (refused, red) or `"lock"` (a guard, blue).

A part's `stage` is the last stage finished, one of `Plan`, `Critic`, `Build`, `Test`, `Ship`. The next stage is shown as up next. Leave it out and no progress bar is drawn.

Counters beside the headline are worked out by the page: number of parts, number of ships, checks met, and questions waiting.

Parts not named in any ship appear in a last stop, "Not in a ship yet" (or "Parts" when there are no ships at all).

## Widgets (`plan.widgets`, card #1017)

Since #1017 the Plan tab is built from widgets. `plan.widgets` is an ordered list; the page draws them top to bottom and skips any type it does not know (or one whose data is empty). A card with no `plan.widgets` still works: the older fields above are mapped onto the same widgets in the old order (goal, next, picture, decisions, ships, risks, doneWhen, outOfScope, folds).

Every widget is `{ type, title?, width?, ... }`. `title` replaces the block's heading (the new kinds have no heading without one). `width: "half"` puts it beside the next half widget on a wide screen; on a phone everything is full width. Text fields take the light marks above unless the row says markdown.

Two safety nets: if the card has a question and the list has no `decisions` widget, one is added after the goal; if the detail row has a `summary` and the list has no `folds` widget, a folds widget is added at the end (the "Full plan text" fold).

### Today's widgets

| type | Fields | Notes |
|---|---|---|
| `goal` | `text?`, `counters?` | Headline plus counters. No `text`: falls back as `plan.goal` did. `counters: false` hides them. |
| `next` | `text?` | Next step callout; defaults to the detail row's `next`. |
| `picture` | `lanes` | Today/After picture, same lane shape as `plan.picture`. |
| `decisions` | none | The card's `question`(s), with answer buttons. |
| `ships` | `parts`, `ships?`, `start?`, `end?` | Ship order and part cards. Its `parts` also colour the `#n` chips in every other widget. |
| `risks` | `risks?`, `undo?`, `undoNote?` | Risk and undo. Either half alone is fine. |
| `doneWhen` | none | From the detail row's `doneWhen` and `checks`/`results`. |
| `outOfScope` | `items` | Same shape as `plan.outOfScope`. |
| `folds` | `folds?` | Same as `plan.folds`; a fold may also carry `markdown`. The card's summary is always the last fold. |

```json
{ "type": "goal", "text": "To-dos {stay on the page} after it is closed." }
{ "type": "next" }
{ "type": "picture", "title": "Where a to-do is kept", "lanes": [ { "when": "Today", "tone": "bad", "steps": [ { "who": "Page", "title": "Holds the list until it closes" } ], "arrows": [] } ] }
{ "type": "decisions" }
{ "type": "ships", "parts": [ { "n": 1, "title": "Save the list", "size": "S", "stage": "Plan" } ], "ships": [ { "title": "Saving, alone", "parts": [1] } ] }
{ "type": "risks", "risks": [ { "risk": "The browser is out of space", "cover": "Say so, and keep the list on screen" } ], "undo": [ { "parts": [1], "text": "Revert the one PR." } ] }
{ "type": "doneWhen" }
{ "type": "outOfScope", "items": [ "Sharing a list", { "name": "Printing", "note": "its own card" } ] }
{ "type": "folds", "folds": [ { "title": "Critic's notes", "items": [ "..." ] } ] }
```

### New kinds

| type | Fields | Notes |
|---|---|---|
| `markdown` | `text` | Safe subset: `#`–`####` headings, paragraphs, `-` and `1.` lists, `>` quotes, `**bold**`, `*italic*`, `` `code` ``, `[text](https://...)`. Built as text nodes; raw HTML shows as text; only https links. |
| `callout` | `tone`, `title?`, `text?` | `tone`: `info` (blue), `warn` (amber) or `decision` (purple). `text` is markdown. |
| `metrics` | `items: [ { value, label, note?, tone? } ]` | Number tiles. `tone`: `good`, `bad` or `warn` colours the number. |
| `table` | `columns`, `rows`, `caption?` | `columns`: strings, or `{ key, label?, align? }` (`align: "right"` for numbers). `rows`: objects keyed by column key, or arrays in column order. Cells take light marks. |
| `chart` | `kind`, `x`, `series`, `rows`, `stacked?`, `height?` | `kind`: `bar`, `line` or `pie`. `x` is the row key for the labels; `series` are row keys (or `{ key, label }`). Chart.js 4.4.1 from cdnjs, coloured from the board's tokens. |
| `diagram` | `svg` or `mermaid`, `caption?` | `svg`: inline SVG, cleaned by an allowlist (no script, foreignObject, `on*`, links out, `<image>`, animation; `href` only to `#id`; `<style>` and `style` dropped if they hold `url()` to anything but `#id`, `image-set`, `src()`, `@font-face`, `@import` or escapes; the drawing sits in its own closed shadow root so its styles reach nothing else). `mermaid`: source drawn by Mermaid 10.9.1 from cdnjs (strict mode, no HTML labels), then cleaned the same way. |
| `image` | `url`, `caption?`, `alt?` | An artifact asset url (https, or a path inside the artifact). Anything else is dropped. |
| `embed` | `url`, `height?`, `caption?` | An HTML asset in an iframe with `sandbox="allow-scripts"`, labelled with the host it comes from (no same-origin: it cannot reach the board, its data or its sign-in). Height fixed, 120–900, default 360. Same url rule as `image`. |

```json
{ "type": "markdown", "title": "Why", "text": "People lose their list when they **close the page**.\n\n- 40 notes about it (example)\n- 25 asked for saving (example)" }
{ "type": "callout", "tone": "decision", "title": "In Human test: PR 12", "text": "**Your call:** try it, then say ship." }
{ "type": "metrics", "title": "Example counts", "items": [ { "value": 40, "label": "notes" }, { "value": 25, "label": "asked for saving", "tone": "warn" } ] }
{ "type": "table", "width": "half", "columns": [ { "key": "d", "label": "Where it is kept" }, { "key": "n", "label": "Votes", "align": "right" } ], "rows": [ { "d": "In the browser", "n": 25 } ] }
{ "type": "chart", "width": "half", "kind": "bar", "x": "month", "stacked": true, "series": [ { "key": "notes", "label": "Notes" } ], "rows": [ { "month": "January", "notes": 40 } ] }
{ "type": "diagram", "title": "Opening the page", "mermaid": "flowchart TD\n  A[Open the page] --> B{Saved list?}\n  B -- no --> X[Empty list]" }
{ "type": "diagram", "svg": "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 20'><rect width='40' height='20' fill='currentColor'/></svg>" }
{ "type": "image", "url": "https://...asset url...", "caption": "The dashboard today" }
{ "type": "embed", "url": "mini/list.html", "height": 320, "caption": "Try the list" }
```

### Which widgets suit which card

- **Feature or build card** (several parts): goal, decisions, picture (Today/After), ships, risks, doneWhen, outOfScope, folds.
- **Data or analysis card** (counts, lists, cohorts): goal, metrics, table, chart, a data-flow diagram, then ships and risks. Leave out the picture.
- **Security or guard card** (one rule, small change): goal, a callout with where it stands, a diagram of the check, risks with undo, doneWhen.
- **Bug fix**: goal, a markdown "what happens / why" block, risks with undo, doneWhen. Usually no ships.
- **Research or question card**: goal, decisions, markdown findings, a table of options, folds for the sources.
- **UI card**: goal, image (before/after screenshots as assets) or an embed of a mock-up, decisions, doneWhen.

Keep it short: four to eight widgets. Put what the owner must act on (decisions, a decision callout) near the top.

## A complete example

An invented card, for a small to-do list app. `card` holds the card-row fields and `detail` the detail-row fields.

```json
{
  "card": {
    "agents": {
      "router": "passed",
      "planner": "passed",
      "critic": "passed"
    },
    "question": [
      {
        "kind": "Where",
        "text": "Keep the list in this browser?",
        "points": [
          {
            "text": "Nothing to sign in to"
          },
          {
            "text": "It won't follow you to another computer",
            "no": true
          }
        ],
        "options": [
          {
            "key": "yes",
            "label": "Yes"
          },
          {
            "key": "no",
            "label": "No"
          }
        ],
        "recommended": "yes",
        "askedAt": "2030-01-15T10:00:00Z"
      },
      {
        "kind": "Ship order",
        "text": "Ship saving first, on its own?",
        "points": [
          {
            "text": "#1 is small and useful by itself"
          },
          {
            "text": "#2 follows when it is ready"
          }
        ],
        "options": [
          {
            "key": "yes",
            "label": "Yes",
            "detail": "Two ships"
          },
          {
            "key": "no",
            "label": "No",
            "detail": "One ship, both parts"
          }
        ],
        "recommended": "yes",
        "askedAt": "2030-01-15T10:00:00Z"
      }
    ]
  },
  "detail": {
    "agentNotes": {
      "router": "Split into 2 parts",
      "planner": "Plan written",
      "critic": "Passed, 2 notes",
      "tester": "After the build",
      "reviewer": "After the build"
    },
    "plan": {
      "goal": "The to-do list {is still there tomorrow}. It ~disappears when the page closes~.",
      "picture": {
        "title": "Where a to-do is kept",
        "lanes": [
          {
            "when": "Today",
            "note": "easily lost",
            "tone": "bad",
            "steps": [
              {
                "who": "You",
                "title": "Add a to-do"
              },
              {
                "who": "Page",
                "title": "Holds it in memory",
                "text": "Closing the page loses it",
                "hot": true
              }
            ],
            "arrows": [
              "one to-do"
            ]
          },
          {
            "when": "After",
            "note": "kept",
            "tone": "good",
            "steps": [
              {
                "who": "You",
                "title": "Add a to-do"
              },
              {
                "who": "Page",
                "part": 1,
                "title": "Saves it as you type",
                "hot": true,
                "gates": [
                  {
                    "text": "Empty to-do: refused",
                    "tone": "no"
                  },
                  {
                    "text": "Never overwrites a list it can't read",
                    "tone": "lock",
                    "part": 1
                  }
                ]
              },
              {
                "who": "Browser",
                "part": 2,
                "title": "Gives it back",
                "text": "The same list, in the same order"
              }
            ],
            "arrows": [
              "one to-do",
              "the whole list"
            ]
          }
        ]
      },
      "parts": [
        {
          "n": 1,
          "title": "Save the list",
          "size": "S",
          "text": "Every change is saved in the browser.",
          "waits": "Waits on nothing",
          "stage": "Plan"
        },
        {
          "n": 2,
          "title": "Bring it back",
          "size": "S",
          "text": "The page opens with the saved list.",
          "waits": "Waits on #1",
          "stage": "Plan"
        }
      ],
      "start": {
        "label": "Now",
        "title": "Your 2 answers",
        "text": "Then you approve the plan"
      },
      "ships": [
        {
          "label": "Ship 1",
          "title": "Saving, alone",
          "parts": [
            1
          ]
        },
        {
          "label": "Ship 2",
          "title": "Bringing it back",
          "parts": [
            2
          ]
        }
      ],
      "end": {
        "label": "Done",
        "title": "3 checks pass",
        "text": "Closes #3"
      },
      "risks": [
        {
          "risk": "The browser is out of space",
          "cover": "Say so, and keep the list on screen"
        },
        {
          "risk": "An older page can't read the list",
          "cover": "Start empty, and keep the old copy"
        }
      ],
      "undo": [
        {
          "parts": [
            1,
            2
          ],
          "text": "Revert the PR. Nothing to move back."
        }
      ],
      "undoNote": "No list leaves the browser, so nothing else changes.",
      "outOfScope": [
        {
          "name": "Sharing a list"
        },
        {
          "name": "Printing",
          "note": "its own card"
        }
      ],
      "folds": [
        {
          "title": "Critic's notes",
          "note": "2, both for the build",
          "items": [
            "Say what happens in a private window.",
            "Test `loadList` with a damaged list."
          ]
        },
        {
          "title": "Code references",
          "note": "example",
          "pairs": [
            [
              "Where a to-do is added",
              "`index.html:40`"
            ],
            [
              "Branch",
              "`c1-save-the-list`"
            ]
          ]
        },
        {
          "title": "What's already there",
          "text": "Adding and ticking off to-dos.\nNothing is saved yet."
        }
      ]
    }
  }
}
```
