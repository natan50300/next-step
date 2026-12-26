// Pure rules for the medicine cabinet: no screen, no storage. Dates are local "YYYY-MM-DD".
import { dayKey, daysBetween } from "./logic.js";

const addDays = (key, n) => {
  const d = new Date(`${key}T12:00:00`);
  d.setDate(d.getDate() + n);
  return dayKey(d);
};
// the opening day is day one, so "28 days" ends on day 28: for medicine, a day early beats a day late
const openedEnd = (med) => (med.opened && med.afterOpen > 0 ? addDays(med.opened, med.afterOpen - 1) : "");
/** The last good day: the printed date, or sooner when it was opened. "" when neither is known. */
export const endOf = (med) => [med.expiry, openedEnd(med)].filter(Boolean).sort()[0] ?? "";

export function medStatus(med, todayKey) {
  const end = endOf(med);
  if (!end) return { end, left: null, level: "none", reason: "" };
  const left = daysBetween(todayKey, end);
  return { end, left, level: left < 0 ? "gone" : left <= 30 ? "soon" : "ok", reason: end === med.expiry ? "expiry" : "opened" };
}

/** How long, in words: days up to two months, then months, then years. */
export function timeWords(left) {
  if (left === 0) return "היום אחרון";
  if (left === -1) return "פג אתמול";
  const n = Math.abs(left);
  const span = n === 1 ? "יום" : n === 2 ? "יומיים" : n <= 60 ? `${n} ימים`
    : n <= 730 ? (n < 76 ? "חודשיים" : `${Math.floor(n / 30.44)} חודשים`)
      : n < 1096 ? "שנתיים" : `${Math.floor(n / 365.25)} שנים`;
  return left < 0 ? `פג לפני ${span}` : `עוד ${span}`;
}

/** What the today screen should mention: not good any more, or ending within a week. */
export function alerts(meds, todayKey) {
  const list = meds.map((m) => ({ med: m, ...medStatus(m, todayKey) })).filter((s) => s.end);
  return {
    gone: list.filter((s) => s.left < 0).map((s) => s.med),
    week: list.filter((s) => s.left >= 0 && s.left <= 7).map((s) => s.med),
  };
}

// ---- reading the text of a label
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const GOOD = /(?<![A-Z])(?:EXP(?:IRY|IRATION|IRES)?|USE\s*BY|BEST\s*BEFORE|BBE?(?![A-Z]))|תפוגה|תוקף|לשימוש\s*עד/g;
const MADE = /(?<![A-Z])(?:MFG|MFD|MANUF[A-Z]*|PROD(?![A-Z])|PRODUCTION)|ייצור|(?<![א-ת])יצור/g;
const LOT = /(?<![A-Z])(?:LOT|BATCH)|אצווה/g;

/** Uppercase, letters that OCR puts instead of digits are put back, and one separator between digits. */
function clean(text) {
  return String(text)
    .replace(/(?<![A-Za-z])[0-9OoIl|SB]+(?:[./\\-][0-9OoIl|SB]+)*(?![A-Za-z])/g, (t) =>
      (/\d/.test(t) ? t.replace(/[Oo]/g, "0").replace(/[Il|]/g, "1").replace(/S/g, "5").replace(/B/g, "8") : t))
    .toUpperCase()
    .replace(/[ \t]+/g, " ")
    .replace(/(?<=\d) ?[./\\-] ?(?=\d)/g, "/");
}

function makeDate(y, m, d) {
  const year = y < 100 ? 2000 + y : y;
  if (m < 1 || m > 12) return "";
  const last = new Date(year, m, 0).getDate(); // a date with no day means the end of the month
  if (d === undefined) d = last;
  return d < 1 || d > last ? "" : dayKey(new Date(year, m - 1, d, 12));
}

// from the most detailed to the least; what one pattern takes, the next cannot take again
const PATTERNS = [
  [/(?<!\d)(20\d\d)([/ ])(\d\d?)\2(\d\d?)(?!\d)/g, (m) => makeDate(+m[1], +m[3], +m[4])],
  [/(?<!\d)(\d\d?)([/ ])(\d\d?)\2(20\d\d)(?!\d)/g, (m) => makeDate(+m[4], +m[3], +m[1])],
  [/(?<!\d)(\d\d?)\/(\d\d?)\/(\d\d)(?!\d)/g, (m) => makeDate(+m[3], +m[2], +m[1])],
  [/(?<![A-Z\d])(?:(\d\d?)[ ./-]{0,2})?(JAN(?:UARY)?|FEB(?:RUARY)?|MAR(?:CH)?|APR(?:IL)?|MAY|JUNE?|JULY?|AUG(?:UST)?|SEP(?:T(?:EMBER)?)?|OCT(?:OBER)?|NOV(?:EMBER)?|DEC(?:EMBER)?)(?![A-Z])[ ./-]{0,3}(20\d\d|\d\d)(?!\d)/g,
    (m) => makeDate(+m[3], MONTHS.indexOf(m[2].slice(0, 3)) + 1, m[1] ? +m[1] : undefined)],
  [/(?<!\d)(20\d\d)[/ ](\d\d?)(?!\d)/g, (m) => makeDate(+m[1], +m[2])],
  [/(?<!\d)(\d\d?)[/ ](20\d\d)(?!\d)/g, (m) => makeDate(+m[2], +m[1])],
  [/(?<![\d/])(\d\d?)\/(\d\d)(?![\d/])/g, (m) => makeDate(+m[2], +m[1])],
];

function findDates(text) {
  let rest = text;
  const found = [];
  for (const [pattern, read] of PATTERNS) {
    for (const m of rest.matchAll(pattern)) {
      found.push({ at: m.index, date: read(m) });
      rest = rest.slice(0, m.index) + "#".repeat(m[0].length) + rest.slice(m.index + m[0].length);
    }
  }
  return { found, masked: rest };
}

/** "good", "bad" or "" by the closest keyword before the date: at most 2 lines and about 25 letters back. */
function kind(masked, at) {
  let best = null;
  for (const [type, pattern] of [["good", GOOD], ["made", MADE], ["lot", LOT]]) {
    for (const m of masked.slice(0, at).matchAll(pattern)) {
      const end = m.index + m[0].length, gap = masked.slice(end, at);
      if (gap.length > 25 || gap.split("\n").length > 3) continue;
      // a lot word covers only what is written right after it; a production word covers one date
      if (type === "lot" && !/^[\s:.#-]*(?:NO\.?)?[\s:.]*$/.test(gap.replaceAll("#", "@"))) continue;
      if (type === "made" && gap.includes("#")) continue;
      if (!best || end > best.end) best = { type, end };
    }
  }
  return !best ? "" : best.type === "good" ? "good" : "bad";
}

function findExpiry(text, todayKey) {
  const { found, masked } = findDates(clean(text));
  const year = +todayKey.slice(0, 4), rest = todayKey.slice(4);
  const from = `${year - 3}${rest}`, to = `${year + 10}${rest}`;
  const list = found.filter((c) => c.date && c.date >= from && c.date <= to)
    .map((c) => ({ ...c, kind: kind(masked, c.at) })).filter((c) => c.kind !== "bad");
  const good = list.filter((c) => c.kind === "good");
  return (good.length ? good : list).map((c) => c.date).sort().at(-1) ?? "";
}

const LETTERS = /[A-Za-zא-ת]/g;
const DOSE = /\d+(?:[.,]\d+)?\s*(?:MCG|MG|ML|IU|GR?(?![A-Z])|%|מ"ג|מ״ג|מ"ל|מ״ל|מג|מל)/gi;
const GENERIC = /(?<![A-Za-zא-ת])(?:TABLETS?|CAPLETS?|CAPSULES?|FILM|COATED|SYRUP|DROPS|CREAM|OINTMENT|ORAL|SOLUTION|SUSPENSION|FOR|CHILDREN|EACH|CONTAINS|STORE|BELOW|KEEP|OUT|OF|REACH|טבליות|כמוסות|קפליות|סירופ|טיפות|משחה|קרם|לילדים|למבוגרים|לשימוש|חיצוני|פנימי)(?![A-Za-zא-ת])/gi;

function findName(text) {
  const lines = String(text).split(/\r?\n/).map((line) => line.replace(/\s+/g, " ").trim()).filter((line) => {
    const up = clean(line), bare = line.replace(DOSE, "");
    const letters = (bare.match(LETTERS) ?? []).length, all = bare.replace(/\s/g, "").length;
    if (letters < 3 || letters / all < 0.7 || !/[A-Za-zא-ת]{3}/.test(bare)) return false;
    if (findDates(up).found.length || [GOOD, MADE, LOT].some((p) => up.search(p) >= 0)) return false;
    return (bare.replace(GENERIC, "").match(LETTERS) ?? []).length >= 3;
  }).slice(0, 5);
  // the first lines count more, long words and words in capitals look like a brand
  const score = (line, i) => Math.min(8, Math.max(...line.match(/[A-Za-zא-ת]+/g).map((w) => w.length)))
    + (/(?<![A-Za-z])[A-Z]{4,}(?![A-Za-z])/.test(line) ? 4 : 0) - i;
  const best = lines.map((line, i) => ({ line, n: score(line, i) })).sort((a, b) => b.n - a.n)[0];
  return best ? best.line.replace(/^[^A-Za-zא-ת0-9]+|[^A-Za-zא-ת0-9%)]+$/g, "").slice(0, 40).trim() : "";
}

export const parseLabel = (text, todayKey) => ({ expiry: findExpiry(text, todayKey), name: findName(text) });
