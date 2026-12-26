import test from "node:test";
import assert from "node:assert/strict";
import { alerts, endOf, medStatus, parseLabel, timeWords } from "../meds-logic.js";
const T = "2026-12-26";
const expiry = (text) => parseLabel(text, T).expiry;
const med = (o = {}) => ({ expiry: "", opened: "", afterOpen: 0, ...o });

test("month and year, both orders: end of the month", () => {
  assert.equal(expiry("EXP 03/2027"), "2027-03-31");
  assert.equal(expiry("EXP: 2027-03"), "2027-03-31");
  assert.equal(expiry("EXP. 03 2027"), "2027-03-31");
});
test("Hebrew keyword with a short year", () => {
  assert.equal(expiry("תפוגה 08/26"), "2026-08-31");
  assert.equal(expiry("בתוקף עד: 9.28"), "2028-09-30");
});
test("the production date is not the expiry", () => {
  assert.equal(expiry("MFG 01/2025 EXP 01/2028"), "2028-01-31");
  assert.equal(expiry("תאריך ייצור 05/2029\nתפוגה 01/2028"), "2028-01-31");
  assert.equal(expiry("MFD: 06/2026"), "");
});
test("labels and values in two columns", () => assert.equal(expiry("MFG:\nEXP:\n01/2025\n01/2028"), "2028-01-31"));
test("a lot number next to the date", () => assert.equal(expiry("LOT 12345 05.2027"), "2027-05-31"));
test("full dates", () => {
  assert.equal(expiry("15/04/2027"), "2027-04-15");
  assert.equal(expiry("USE BY 15.04.27"), "2027-04-15");
  assert.equal(expiry("2027-04-15"), "2027-04-15");
});
test("month names", () => {
  assert.equal(expiry("EXP MAR 2027"), "2027-03-31");
  assert.equal(expiry("03 MAR 2027"), "2027-03-03");
  assert.equal(expiry("BB SEPTEMBER 28"), "2028-09-30");
});
test("OCR noise", () => {
  assert.equal(expiry("EXP O3/2O27"), "2027-03-31");
  assert.equal(expiry("exp l5/O4/2O27"), "2027-04-15");
});
test("no date, impossible dates and far dates", () => {
  assert.equal(expiry("ACAMOL 500 mg"), "");
  assert.equal(expiry("EXP 13/2027"), "");
  assert.equal(expiry("30/02/2027"), "");
  assert.equal(expiry("05/2019"), "");
  assert.equal(expiry("05/2050"), "");
});
test("without a keyword the latest date wins", () => assert.equal(expiry("01/2025\n07/2028\n03/2027"), "2028-07-31"));
test("February in a leap year", () => assert.equal(expiry("EXP 02/2028"), "2028-02-29"));
test("opened and short lived ends before the printed date", () => {
  const m = med({ expiry: "2028-01-31", opened: "2026-12-20", afterOpen: 28 });
  assert.equal(endOf(m), "2027-01-16");
  assert.equal(medStatus(m, T).reason, "opened");
  assert.equal(endOf(med({ expiry: "2027-01-01", opened: T, afterOpen: 90 })), "2027-01-01");
  assert.equal(endOf(med({ expiry: "2027-01-01", opened: T })), "2027-01-01");
  assert.equal(endOf(med({ opened: T })), "");
});
test("levels and reason", () => {
  const at = (date) => medStatus(med({ expiry: date }), T);
  assert.deepEqual(at("2026-12-25"), { end: "2026-12-25", left: -1, level: "gone", reason: "expiry" });
  assert.equal(at(T).level, "soon");
  assert.equal(at("2027-01-25").level, "soon");
  assert.equal(at("2027-01-26").level, "ok");
  assert.equal(at("").level, "none");
});
test("time in words", () => {
  assert.equal(timeWords(12), "עוד 12 ימים");
  assert.equal(timeWords(0), "היום אחרון");
  assert.equal(timeWords(-3), "פג לפני 3 ימים");
  assert.equal(timeWords(250), "עוד 8 חודשים");
  assert.equal(timeWords(1200), "עוד 3 שנים");
});
test("the today screen gets the gone and the ending ones", () => {
  const a = alerts([med({ expiry: "2026-12-01" }), med({ expiry: "2027-01-02" }), med({ expiry: "2027-01-03" }), med()], T);
  assert.deepEqual([a.gone.length, a.week.length], [1, 1]);
});
test("the name is picked from a label", () => {
  assert.equal(parseLabel("ACAMOL\n500 mg\nParacetamol\n20 TABLETS\nEXP 03/2027\nLOT A123", T).name, "ACAMOL");
  assert.equal(parseLabel("~ |\n20 טבליות\nנורופן לילדים\n100 מ\"ג\nתפוגה 08/27", T).name, "נורופן לילדים");
  assert.equal(parseLabel("500 mg\nEXP 03/2027\n..", T).name, "");
});
