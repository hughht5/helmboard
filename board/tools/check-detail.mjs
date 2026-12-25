#!/usr/bin/env node
// #1118 Check a Helmboard detail row (cards/<n>/detail/full) before writing it.
// Usage: node tools/check-detail.mjs <detail.json> [--card <card.json>]     (detail "-" = stdin)
// Fails on: plan not an object; unknown widget; bad folds; questions written in the plan text with no card `question`
// list (an error without --card or when the card is in Plan review).
// Exit 0 = fine to write; 1 = fix the errors printed. Warnings don't block.
// The board still renders bad shapes (it falls back to raw text), but this keeps plans visual.
import fs from "node:fs";

const WIDGET_TYPES = ["goal", "next", "picture", "decisions", "ships", "risks", "doneWhen", "outOfScope", "folds",
  "diagram", "image", "callout", "markdown", "table", "metrics", "chart"];
const EXAMPLE = `{"plan": {"widgets": [
  {"type": "goal", "text": "One line: what is true when this is done"},
  {"type": "diagram", "title": "Flow", "mermaid": "flowchart LR; A-->B"},
  {"type": "folds", "folds": [{"title": "Detail", "markdown": "## ...\\n- ..."}]}
]}}
  or the older object form: {"plan": {"goal": "...", "folds": [{"title": "...", "markdown": "..."}]}}`;

// Same test as board.html's questionsInText (keep the two copies identical).
// #1175 Open questions (need buttons) vs recorded decisions. A "Questions" heading, or a "Decisions"
// heading marked open ("Open decisions", "Decisions needed", "Decisions for the owner"), is open. A plain
// "Decisions" heading is open only when a line under it still ends in "?" or offers a "(recommended)"
// option. A heading marked recorded
// ("Decisions (answered)", "Decisions made", "Answered questions") never is, and neither is the
// `decisions` widget's own type name, and "not yet"/"none" wording is never recorded. Otherwise 2+ list
// lines ending in "?" anywhere, recorded sections included (an answered item doesn't end in "?").
const Q_HEAD = /^\s*(?:#{1,6}\s+)?(?:\*\*)?\s*((?:(?:open|key|pending|outstanding|unanswered|unresolved|answered|recorded|settled|resolved|final|owner['’]?s|our|the)\s+)*)(questions?|decisions?)((?:\s*\([^)?]{0,60}\)|\s+(?:for|to|from|by)\s+\w+|\s+(?:needed|made|taken|recorded|answered|settled|resolved|agreed|decided|so\s+far|pending(?:\s+\w+)?|still\s+(?:open|to\s+make|to\s+take)|not\s+yet(?:\s+\w+)?|to\s+make|to\s+take)|\s+[—–-]\s+[^?*:]{1,60})*)\s*(?:\*\*)?\s*:?\s*(?:\*\*)?\s*$/i;
const Q_LINE = /^\s*(?:\d+[.)]|[-*•]|Q\d+[:.)]?)\s+.*\?\s*(?:\*\*)?\s*$/;
const Q_REC = /\b(?:answered|made|recorded|settled|taken|agreed|resolved|decided|final|so\s+far)\b/i;
const Q_OPEN = /\b(?:open|pending|outstanding|unanswered|unresolved|needed|still\s+to|to\s+(?:make|take|decide|owner)|for\s+\w+)\b/i;
const Q_NEG = /\b(?:not\s+(?:yet|made|taken|answered|decided|settled|resolved|recorded)|none\s+(?:\w+\s+)?(?:answered|made|taken|decided|settled|resolved)|yet\s+to|no\s+answers?)\b/i;
const Q_SHUT = /\b(?:nothing|none|no)\s+(?:\w+\s+)?(?:open|pending|outstanding|blockers?|questions?)\b/gi;
const ANY_HEAD = /^\s*(?:#{1,6}(?:\s|$)|\*\*[^*]+\*\*\s*:?\s*$)/;
function planLines(x, out = []) {
  if (typeof x === "string") out.push(...x.split(/\r?\n/), "#");
  else if (Array.isArray(x)) x.forEach(y => planLines(y, out));
  else if (x && typeof x === "object") {
    const fold = typeof x.title === "string" && ["markdown", "text", "items", "pre"].some(k => x[k] != null);
    if (fold) out.push("## " + x.title);
    Object.keys(x).forEach(k => { if (k !== "svg" && k !== "type" && !(fold && k === "title")) planLines(x[k], out); });
    if (fold) out.push("#");
  }
  return out;
}
export function questionsInText(plan) {
  let sec = null, found = false, qLines = 0;
  const close = () => { if (sec && !sec.rec && (sec.open || sec.q)) found = true; sec = null; };
  const L = planLines(plan);
  // A "?" line is answered by the next line when that line starts "Answer:", "A:", "Decided", "The owner:" or an arrow,
  // or, inside a recorded section only, when it is plain or indented text or an indented sub-bullet ("  Own repo.").
  // Elsewhere a line under a question is context ("Recommended: 500"), and the question stays open.
  const answered = (i, rec) => { const n = L.slice(i + 1).find(x => x.trim()); if (!n || ANY_HEAD.test(n) || Q_HEAD.test(n)) return false;
    const mk = /^\s*(?:[-*•]\s+)?(?:\*\*|__)?(?:(?:answer(?:ed)?|a|decided|decision|agreed|owner(?:\s+said)?)\s*(?:\*\*|__)?\s*:|decided\b|→|->|=>|⇒)(.*)$/i.exec(n);
    if (mk) { const rest = mk[1].replace(/^[\s*_]+/, ""); return rest !== "" && !/^(?:tbd|tbc|pending|open|unknown|\?)/i.test(rest); } // "Answer: TBD" is not an answer
    return !!rec && (/^\s{2,}\S/.test(n) || !/^\s*(?:\d+[.)]|[-*•]|Q\d+[:.)]?)\s/.test(n)); };
  for (let i = 0; i < L.length; i++) {
    const l = L[i], m = Q_HEAD.exec(l);
    if (m) {
      close();
      const words = ((m[1] || "") + " " + (m[3] || "")).replace(Q_SHUT, " "), rec = Q_REC.test(words) && !Q_NEG.test(words);
      sec = { rec, open: !rec && (/^q/i.test(m[2]) || Q_OPEN.test(words) || Q_NEG.test(words)), q: false };
    } else if (ANY_HEAD.test(l)) close();
    else {
      const ask = /\?\s*(?:\*\*)?\s*$/.test(l) && !answered(i, sec && sec.rec);
      if (sec && (ask || /\(recommended\)/i.test(l))) sec.q = true;
      if (ask && Q_LINE.test(l)) qLines++;
    }
  }
  close();
  return found || qLines >= 2;
}
const Q_EXAMPLE = `card row cards/<n>: {"question": [{"kind": "Where", "text": "Keep the list in this browser?", "options": [{"key": "yes", "label": "Yes"}, {"key": "no", "label": "No", "detail": "needs a sign-in"}], "askedAt": "2030-01-15T10:00:00Z"}]}`;

export function checkDetail(d, card) {
  const errors = [], warnings = [];
  if (!d || typeof d !== "object" || Array.isArray(d)) return { errors: ["the row must be a JSON object"], warnings };
  const P = d.plan;
  if (P !== undefined) {
    if (typeof P === "string") errors.push("plan is a string: it must be an object ({widgets:[...]} or {goal, folds:[{title, markdown}]})");
    else if (!P || typeof P !== "object" || Array.isArray(P)) errors.push("plan must be an object, not " + (Array.isArray(P) ? "a list" : typeof P));
    else {
      if (P.widgets !== undefined) {
        if (!Array.isArray(P.widgets)) errors.push("plan.widgets must be a list");
        else P.widgets.forEach((w, i) => {
          if (!w || typeof w !== "object") errors.push(`plan.widgets[${i}] must be an object`);
          else if (!WIDGET_TYPES.includes(w.type)) errors.push(`plan.widgets[${i}].type "${w.type}" is not one of ${WIDGET_TYPES.join(", ")}`);
          else if (w.type === "folds") checkFolds(w.folds, `plan.widgets[${i}].folds`, errors);
        });
      } else if (!["goal", "picture", "parts", "ships", "risks", "folds", "outOfScope"].some(k => P[k] != null))
        errors.push("plan has none of the fields the board reads (widgets, goal, folds, picture, parts, ships, risks, outOfScope)");
      if (P.folds !== undefined) checkFolds(P.folds, "plan.folds", errors);
      const hasQ = card && [].concat(card.question || []).some(q => q && q.text);
      if (questionsInText(P) && !hasQ) {
        const msg = "plan asks questions in its text, but the card has no `question` list: questions must be buttons. Move them to the card row and remove them from the plan. Example: " + Q_EXAMPLE;
        if (!card || card.column === "Plan review") errors.push(msg + (card ? "" : " (pass --card <card.json> if the card already has them)")); else warnings.push(msg);
      }
      if (card && card.question != null) [].concat(card.question).forEach((q, i) => {
        if (!q || typeof q.text !== "string" || !q.text) errors.push(`question[${i}] needs text`);
        else if (!Array.isArray(q.options) || !q.options.length || q.options.some(o => !o || o.key == null || !o.label)) errors.push(`question[${i}] needs options [{key, label, detail?}]`);
      });
      if (P.widgets === undefined) warnings.push("plan has no widgets: Plans are visual (brief-rules.md); prefer plan.widgets");
    }
  }
  if (d.testIntro !== undefined && typeof d.testIntro !== "string" && !(Array.isArray(d.testIntro) && d.testIntro.every(t => typeof t === "string")))
    errors.push("testIntro must be a markdown string or a list of strings");
  if (d.testVisuals !== undefined && !Array.isArray(d.testVisuals)) errors.push("testVisuals must be a list of widgets");
  if (d.beforeAfter !== undefined) {
    if (!Array.isArray(d.beforeAfter)) errors.push("beforeAfter must be a list of {label, before:{url,text}, after:{url,text}}");
    else d.beforeAfter.forEach((x, i) => { if (!x || typeof x !== "object" || !(x.before || x.after)) errors.push(`beforeAfter[${i}] needs before and/or after`); });
  }
  return { errors, warnings };
}
function checkFolds(F, at, errors) {
  if (!Array.isArray(F)) { errors.push(`${at} must be a list of {title, markdown}`); return; }
  F.forEach((x, i) => {
    if (!x || typeof x !== "object") errors.push(`${at}[${i}] must be an object {title, markdown}`);
    else { if (!x.title) errors.push(`${at}[${i}] has no title`); if (!(x.markdown || x.text || (Array.isArray(x.items) && x.items.length))) errors.push(`${at}[${i}] has no markdown, text or items`); }
  });
}

if (import.meta.url === new URL("file://" + (process.argv[1] || "").replace(/\\/g, "/").replace(/^\/?/, "/")).href || /check-detail\.mjs$/.test(process.argv[1] || "")) {
  const argv = process.argv.slice(2), ci = argv.indexOf("--card"), cardFile = ci >= 0 ? argv.splice(ci, 2)[1] : null, arg = argv[0];
  if (!arg) { console.error("usage: node tools/check-detail.mjs <detail.json | -> [--card <card.json>]"); process.exit(2); }
  let card = null;
  if (cardFile) { try { card = JSON.parse(fs.readFileSync(cardFile, "utf8")); if (card.data && !card.column) card = card.data; } catch (e) { console.error("card not JSON: " + e.message); process.exit(1); } }
  let d;
  try { d = JSON.parse(fs.readFileSync(arg === "-" ? 0 : arg, "utf8")); } catch (e) { console.error("not JSON: " + e.message); process.exit(1); }
  if (d && d.data && typeof d.data === "object" && !d.plan) d = d.data; // accepts an ArtifactData read result too
  const { errors, warnings } = checkDetail(d, card);
  warnings.forEach(w => console.log("warn: " + w));
  if (errors.length) { errors.forEach(e => console.log("ERROR: " + e)); console.log("\nExpected shape:\n" + EXAMPLE); process.exit(1); }
  console.log("ok: detail row is in the board's format"); process.exit(0);
}
