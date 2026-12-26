import { calendarFile, dayKey, daysBetween, dueReminders, isDone, nextStep, ordered, reveal, TILES } from "./logic.js";
import { medicines } from "./meds.js";
import { COUNT, scene, sceneName, sceneUrl } from "./scenes.js";
import { any, DONE, FINISH, MORNING, ofDay, QUOTES } from "./words.js";

const KEY = "next-step.v1";
const $ = (s, el = document) => el.querySelector(s);
const html = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const today = () => dayKey(new Date());
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fresh = () => ({ tasks: [], scene: 0, open: 0, album: [], meds: [], people: ["אביגיל"] });
function load() {
  try { return { ...fresh(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return fresh(); }
}
let state = load(), tab = "today", draft = null, newTile = -1, toastTimer;
let month = today().slice(0, 7), picked = today(); // the month and day open in the calendar
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    toast("לא הצלחתי לשמור. ייתכן שאין מקום בטלפון.");
    return false;
  }
}

const ICONS = {
  today: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4"/>',
  tasks: '<path d="M10 6h10M10 12h10M10 18h10M3.6 6l1.2 1.2L7 5M3.6 12l1.2 1.2L7 11M3.6 18l1.2 1.2L7 17"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="8.5" cy="14.5" r=".6"/><circle cx="12" cy="14.5" r=".6"/><circle cx="15.5" cy="14.5" r=".6"/>',
  next: '<path d="M15 5.5L8.5 12l6.5 6.5"/>',
  prev: '<path d="M9 5.5l6.5 6.5L9 18.5"/>',
  album: '<rect x="3" y="4" width="18" height="16" rx="3.5"/><circle cx="8.6" cy="9.4" r="1.7"/><path d="M3.6 17.5l5-4.6 3.4 3 3.6-3.8 5 4.9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M5 12.6l4.6 4.6L19 7.4"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2.2 2.2 0 0 0 4 0"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  up: '<path d="M12 19V5.5M6 11l6-6 6 6"/>',
  date: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.9 12.5h9.2L17.5 7"/>',
  meds: '<path d="M10.4 20.4a4.8 4.8 0 0 1-6.8-6.8l10-10a4.8 4.8 0 0 1 6.8 6.8zM8.6 8.6l6.8 6.8"/>',
  pen: '<path d="M4.5 19.5l1-4.2L15.8 5a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.7 18.5z"/><path d="M13.8 7l3.2 3.2"/>',
  camera: '<path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.4"/>',
  spark: '<path d="M12 4.5c1.6 3.6 3.9 5.9 7.5 7.5-3.6 1.6-5.9 3.9-7.5 7.5-1.6-3.6-3.9-5.9-7.5-7.5 3.6-1.6 5.9-3.9 7.5-7.5z"/>',
  flag3: '<path d="M6 21V4M6 4.8h12l-2.6 4 2.6 4H6"/>',
  flag2: '<path d="M12 4.2l2.3 4.9 5.3.7-3.9 3.7 1 5.3-4.7-2.6-4.7 2.6 1-5.3-3.9-3.7 5.3-.7z"/>',
  flag1: '<path d="M18.5 14.5A7.5 7.5 0 0 1 9.5 5.5a7.5 7.5 0 1 0 9 9z"/>',
};
const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const PRIORITY = { 3: "דחוף", 2: "חשוב", 1: "יכול לחכות" };

const shortDate = (key) => new Date(`${key}T12:00:00`).toLocaleDateString("he-IL", { day: "numeric", month: "long" });
function dateWords(key) {
  const n = daysBetween(today(), key);
  if (n === 0) return "היום";
  if (n === 1) return "מחר";
  if (n > 1 && n < 7) return new Date(`${key}T12:00:00`).toLocaleDateString("he-IL", { weekday: "long" });
  return n < 0 ? `מחכה מ-${shortDate(key)}` : shortDate(key);
}
const chips = (t) => `<span class="chip p${t.priority}">${icon("flag" + t.priority)}${PRIORITY[t.priority]}</span>`
  + (t.due ? `<span class="chip">${icon("date")}${dateWords(t.due)}</span>` : "")
  + (t.remind ? `<span class="chip">${icon("bell")}${html(t.remind.time)}</span>` : "");
function progress(t) {
  if (!t.steps.length) return "";
  const n = t.steps.filter((s) => s.done).length;
  return `<div class="steps-bar" role="img" aria-label="${n} מתוך ${t.steps.length} צעדים">${t.steps.map((s) => `<i class="${s.done ? "on" : ""}"></i>`).join("")}</div>`;
}

/** A picture with its sentence. n counts the pictures from the first one, so a picture that returns gets a new sentence. */
const poster = (i, n) => `<div class="poster">${scene(i)}<p>${QUOTES[n % QUOTES.length]}</p></div>`;
const ORDER = [2, 5, 0, 4, 1, 3]; // which piece of the picture opens first
function picture() {
  const left = TILES - state.open;
  const tiles = Array.from({ length: TILES }, (_, i) => {
    const at = ORDER.indexOf(i);
    return `<div class="tile ${at < state.open ? (at === newTile ? "opening" : "open") : ""}">${icon("spark")}</div>`;
  }).join("");
  return `<section class="picture" aria-label="התמונה המוסתרת">${poster(state.scene, state.album.length)}<div class="tiles">${tiles}</div>
    <p class="left">${!state.open ? "כל צעד חושף חלק מהתמונה" : left === 1 ? "עוד צעד אחד והתמונה שלך" : `עוד ${left} צעדים והתמונה שלך`}</p></section>`;
}
function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "לילה טוב" : h < 12 ? "בוקר טוב" : h < 17 ? "צהריים טובים" : h < 21 ? "ערב טוב" : "לילה טוב";
}
const STAIRS = `<svg class="empty-art" viewBox="0 0 220 130" aria-hidden="true"><circle cx="172" cy="36" r="22" fill="#FFD9A0"/><path d="M14 122V98H62V74H110V50H158V122Z" fill="#FFC2D6"/><path d="M62 122V98H110V74H158V122Z" fill="#F58BB0"/><path d="M110 122V98H158V122Z" fill="#E0457F"/><path d="M134 50V16" stroke="#5E1F48" stroke-width="3" stroke-linecap="round"/><path d="M135 17H158L151 25L158 33H135Z" fill="#C2185B"/></svg>`;
const empty = (title, text) => `<section class="empty">${STAIRS}<h2>${title}</h2><p>${text}</p><button class="big" data-do="add">${icon("plus")}משימה חדשה</button></section>`;

function focusCard(list) {
  const t = list[0], s = nextStep(t);
  return `<section class="focus"><p class="label">הצעד הבא שלך</p><h2>${html(s ? s.title : t.title)}</h2>${s ? `<p class="of">מתוך: ${html(t.title)}</p>` : ""}
    <div class="chips">${chips(t)}</div>${progress(t)}
    <button class="big" data-do="done" data-id="${t.id}">${icon("check")}סיימתי</button>
    ${list.length > 1 ? `<button class="quiet" data-do="later" data-id="${t.id}">לא עכשיו, אפשר משהו אחר?</button>` : ""}</section>`;
}
function afterList(list) {
  if (list.length < 2) return "";
  return `<h3>ואחר כך</h3><ol class="after">${list.slice(1, 5).map((t) => {
    const s = nextStep(t), small = s ? html(t.title) : t.due ? dateWords(t.due) : "";
    return `<li><button data-do="edit" data-id="${t.id}"><span class="dot p${t.priority}">${icon("flag" + t.priority)}</span><span><b>${html(s ? s.title : t.title)}</b>${small ? `<small>${small}</small>` : ""}</span></button></li>`;
  }).join("")}</ol>`;
}
function card(t) {
  const steps = t.steps.length ? t.steps : [{ id: "", title: "סיימתי את המשימה", done: t.done }];
  return `<article class="card ${isDone(t) ? "finished" : ""}"><button class="top" data-do="edit" data-id="${t.id}"><h2>${html(t.title)}</h2><div class="chips">${chips(t)}</div></button>${progress(t)}
    ${steps.map((s) => `<button class="step ${s.done ? "on" : ""}" role="checkbox" aria-checked="${!!s.done}" data-do="toggle" data-id="${t.id}" data-step="${s.id}"><i>${icon("check")}</i><span>${html(s.title)}</span></button>`).join("")}</article>`;
}
/** The tasks that belong to a day: their date is that day, or their reminder is set for it. */
const onDay = (key) => state.tasks.filter((t) => t.due === key || (t.remind && !t.remind.daily && t.remind.date === key))
  .sort((a, b) => isDone(a) - isDone(b) || b.priority - a.priority);
function monthGrid() {
  const [y, m] = month.split("-").map(Number), first = new Date(y, m - 1, 1), days = new Date(y, m, 0).getDate();
  const cells = Array.from({ length: first.getDay() }, () => "<span></span>"); // the week starts on Sunday
  for (let d = 1; d <= days; d++) {
    const key = `${month}-${String(d).padStart(2, "0")}`, list = onDay(key), open = list.filter((t) => !isDone(t));
    const marks = open.slice(0, 3).map((t) => `<i class="p${t.priority}"></i>`).join("") || (list.length ? '<i class="ok"></i>' : "");
    const cls = [key === today() && "now", key === picked && "picked", key < today() && "past", open.length && "busy"].filter(Boolean).join(" ");
    cells.push(`<button class="${cls}" data-do="day" data-day="${key}" aria-label="${shortDate(key)}${list.length ? `, ${open.length ? `${open.length} משימות` : "הכול עשוי"}` : ""}"${key === picked ? ' aria-pressed="true"' : ""}><b>${d}</b><span>${marks}</span></button>`);
  }
  return cells.join("");
}
function dayList() {
  const list = onDay(picked), past = picked < today();
  const title = daysBetween(today(), picked) >= 0 && daysBetween(today(), picked) < 7 ? `${dateWords(picked)}, ${shortDate(picked)}` : new Date(`${picked}T12:00:00`).toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long" });
  const items = list.map((t) => {
    const s = nextStep(t), done = isDone(t);
    return `<li class="${done ? "finished" : ""}"><button data-do="edit" data-id="${t.id}"><span class="dot p${t.priority}">${icon(done ? "check" : "flag" + t.priority)}</span><span><b>${html(t.title)}</b><small>${done ? "עשית את זה" : s ? `הצעד הבא: ${html(s.title)}` : t.due === picked ? "תאריך היעד" : `תזכורת ב-${html(t.remind.time)}`}</small></span></button></li>`;
  }).join("");
  return `<h3>${title}</h3>${list.length ? `<ol class="after">${items}</ol>` : `<p class="line free">${past ? "לא היה כאן כלום." : "יום פנוי. אפשר לשים בו משהו."}</p>`}
    ${past ? "" : `<button class="soft add-day" data-do="add" data-day="${picked}">${icon("plus")}משימה ליום הזה</button>`}`;
}
const VIEWS = {
  today() {
    const list = ordered(state.tasks, today());
    return `<header><p class="day">${new Date().toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long" })}</p>
      <h1>${greeting()}, <b>אביגיל</b></h1><p class="line">${ofDay(MORNING, today())}</p></header>${picture()}${meds.notice()}
      ${list.length ? focusCard(list) + afterList(list)
    : state.tasks.length ? empty("הכול עשוי. איזה כיף", "אפשר לנוח, או להוסיף משהו חדש.")
      : empty("מה יושב לך על הראש?", "כותבים משימה, מחלקים אותה לצעדים קטנים, וכאן תראי מה עכשיו.")}`;
  },
  tasks() {
    const open = ordered(state.tasks, today()), done = state.tasks.filter(isDone).reverse();
    return `<header class="row"><h1>המשימות שלי</h1><button class="add" data-do="add" aria-label="משימה חדשה">${icon("plus")}</button></header>
      ${open.length ? `<p class="line">מסודרות לפי מה שכדאי קודם.</p>${open.map(card).join("")}` : empty("אין משימות פתוחות", "כשמשהו יצוץ, כותבים אותו כאן ומפנים את הראש.")}
      ${done.length ? `<details><summary>דברים שכבר עשית (${done.length})</summary>${done.map(card).join("")}</details>` : ""}`;
  },
  calendar() {
    const [y, m] = month.split("-").map(Number);
    const name = new Date(y, m - 1, 15).toLocaleDateString("he-IL", { month: "long", year: "numeric" });
    return `<header class="row"><h1>לוח שנה</h1>${month !== today().slice(0, 7) || picked !== today() ? '<button class="soft back-today" data-do="month" data-to="now">היום</button>' : ""}</header>
      <section class="cal"><div class="row month"><button class="round" data-do="month" data-to="-1" aria-label="החודש הקודם">${icon("prev")}</button><h2>${name}</h2><button class="round" data-do="month" data-to="1" aria-label="החודש הבא">${icon("next")}</button></div>
      <div class="week" aria-hidden="true">${["א", "ב", "ג", "ד", "ה", "ו", "ש"].map((d) => `<span>${d}</span>`).join("")}</div><div class="days">${monthGrid()}</div></section>${dayList()}`;
  },
  album() {
    return `<header><h1>הגלריה שלי</h1><p class="line">${state.album.length ? "כל תמונה כאן היא שישה צעדים שעשית." : "כאן יישמרו התמונות שתגלי."}</p></header>
      <div class="album"><figure class="hidden-one">${scene(state.scene)}<div>${icon("spark")}<b>${state.open} מתוך ${TILES}</b></div></figure>
      ${state.album.map((a, i) => `<figure>${poster(a.scene, state.album.length - 1 - i)}<figcaption><b>${sceneName(a.scene)}</b><small>${shortDate(a.day)}</small></figcaption></figure>`).join("")}</div>`;
  },
};
// ---- medicines (the screens are in meds.js)
const meds = medicines({ state: () => state, save, render, toast, undoable, icon, html, today, newId, sheet: $("#sheet") });
VIEWS.meds = meds.view;

function render() {
  const main = $("#main"), moved = main.dataset.tab !== tab;
  main.innerHTML = VIEWS[tab]();
  main.dataset.tab = tab;
  main.classList.toggle("enter", moved);
  $("#nav").innerHTML = [["today", "היום"], ["tasks", "משימות"], ["calendar", "לוח שנה"], ["meds", "תרופות"], ["album", "גלריה"]]
    .map(([id, label]) => `<button data-do="tab" data-tab="${id}" ${tab === id ? 'aria-current="page"' : ""}>${icon(id)}${label}</button>`).join("");
  newTile = -1;
  new Image().src = sceneUrl((state.scene + 1) % COUNT); // the next picture is ready when it is needed
}
function toast(text, undo) {
  clearTimeout(toastTimer);
  const el = $("#toast");
  el.innerHTML = `<span>${html(text)}</span>${undo ? '<button type="button">ביטול</button>' : ""}`;
  if (undo) $("button", el).onclick = () => { undo(); el.classList.remove("show"); };
  el.classList.add("show");
  toastTimer = setTimeout(() => el.classList.remove("show"), 5000);
}
/** Keeps a copy, and returns the function that brings it back. */
function undoable() {
  const before = JSON.stringify(state);
  return () => { state = JSON.parse(before); save(); render(); };
}

function complete(t, step) {
  const undo = undoable(), what = step ?? t;
  what.done = true;
  let finished = null;
  if (!what.counted) { // a step opens one piece only, also when it is unmarked and marked again
    what.counted = true;
    newTile = state.open;
    finished = reveal(state, COUNT, today());
  }
  save();
  render();
  if (finished !== null) return party(finished);
  toast(isDone(t) && t.steps.length ? `סיימת: ${t.title}` : any(DONE), undo);
}
function party(i) {
  const el = $("#party"), colors = ["#E0457F", "#FFB347", "#8E62C4", "#FF8FB3", "#4FBFC9"];
  const bits = Array.from({ length: 36 }, (_, n) => `<i style="left:${Math.random() * 100}%;background:${colors[n % 5]};animation-delay:${Math.random() * 0.7}s;--turn:${Math.random() * 720}deg"></i>`).join("");
  el.innerHTML = `<div class="bits">${bits}</div><div class="win" role="dialog" aria-modal="true" aria-label="התמונה נחשפה">${poster(i, state.album.length - 1)}<h2>גילית: ${sceneName(i)}</h2><p>${any(FINISH)}</p><button class="big" type="button">לתמונה הבאה</button></div>`;
  el.hidden = false;
  $("button", el).onclick = () => { el.hidden = true; el.innerHTML = ""; };
  $("button", el).focus({ preventScroll: true });
}

// ---- add and edit
const sheet = $("#sheet");
function openSheet(t, due = "") {
  draft = t ? structuredClone(t) : { id: newId(), title: "", priority: 2, due, created: today(), steps: [], done: false, isNew: true };
  drawSheet();
  sheet.showModal();
  sheet.scrollTop = 0;
  if (t) sheet.focus(); else $("#title").focus();
}
function readDraft() {
  if (!draft || !$("#title")) return;
  draft.title = $("#title").value;
  draft.due = $("#due").value;
  draft.typing = $("#new-step").value;
  sheet.querySelectorAll("[data-name]").forEach((el) => { draft.steps[el.dataset.name].title = el.value; });
  if (draft.remind) draft.remind = { ...draft.remind, date: $("#r-date").value, time: $("#r-time").value, daily: $("#r-daily").checked };
}
function addStep() {
  const v = $("#new-step").value.trim();
  draft.typing = "";
  if (v) draft.steps.push({ id: newId(), title: v, done: false });
  return !!v;
}
function drawSheet() {
  const r = draft.remind;
  const steps = draft.steps.map((s, i) => `<div class="edit-step"><b>${i + 1}</b><input data-name="${i}" maxlength="120" autocomplete="off" aria-label="צעד ${i + 1}" value="${html(s.title)}">
    ${i ? `<button type="button" data-form="up" data-n="${i}" aria-label="להעלות את צעד ${i + 1}">${icon("up")}</button>` : ""}<button type="button" data-form="remove" data-n="${i}" aria-label="למחוק את צעד ${i + 1}">${icon("close")}</button></div>`).join("");
  const remind = r ? `<div class="remind"><div class="two"><label>יום<input id="r-date" type="date" value="${r.date}"></label><label>שעה<input id="r-time" type="time" value="${r.time}"></label></div>
    <label class="switch"><span>כל יום, עד שזה נגמר</span><input id="r-daily" type="checkbox" role="switch" ${r.daily ? "checked" : ""}></label>
    <button type="button" class="soft" data-form="calendar">${icon("date")}להוסיף ליומן של הטלפון</button>
    <p class="hint">היומן מזכיר גם כשהאפליקציה סגורה. תזכורת יומית נכנסת אליו ל-14 ימים.</p></div>` : "";
  sheet.innerHTML = `<form id="task-form" novalidate><div class="row"><h2>${draft.isNew ? "משימה חדשה" : "עריכת משימה"}</h2><button type="button" class="round" data-form="close" aria-label="סגירה">${icon("close")}</button></div>
    <label class="field"><span>מה צריך לעשות?</span><input id="title" maxlength="120" autocomplete="off" placeholder="למשל: להוציא רישיון נהיגה" value="${html(draft.title)}"></label><p class="error" id="error" role="alert"></p>
    <p class="cap">כמה זה חשוב?</p><div class="prio" role="radiogroup" aria-label="עדיפות">${[3, 2, 1].map((n) => `<button type="button" role="radio" aria-checked="${draft.priority === n}" class="p${n}" data-form="priority" data-n="${n}">${icon("flag" + n)}${PRIORITY[n]}</button>`).join("")}</div>
    <p class="cap">צעדים קטנים</p>${steps}
    <div class="edit-step new"><input id="new-step" maxlength="120" autocomplete="off" enterkeyhint="done" aria-label="צעד חדש" placeholder="${draft.steps.length ? "ומה אחר כך?" : "מה הדבר הראשון שצריך?"}" value="${html(draft.typing ?? "")}"><button type="button" data-form="add" aria-label="להוסיף צעד">${icon("plus")}</button></div>
    <label class="field line-field"><span>${icon("date")}עד מתי? <small>לא חובה</small></span><input id="due" type="date" value="${draft.due}"></label>
    <label class="switch"><span>${icon("bell")}להזכיר לי</span><input id="remind" type="checkbox" role="switch" ${r ? "checked" : ""}></label>${remind}
    <button class="big" type="submit">שמירה</button>${draft.isNew ? "" : `<button type="button" class="quiet" data-form="delete">${icon("trash")}מחיקת המשימה</button>`}</form>`;
}
function redraw(focus) {
  const y = sheet.scrollTop;
  drawSheet();
  sheet.scrollTop = y;
  if (focus) $(focus)?.focus({ preventScroll: true });
}
function problem(text, field) {
  $("#error").textContent = text;
  $(field)?.focus();
  return false;
}
/** Takes what was typed and checks it. */
function ready() {
  readDraft();
  if (addStep()) redraw();
  draft.title = draft.title.trim();
  draft.steps = draft.steps.map((s) => ({ ...s, title: s.title.trim() })).filter((s) => s.title);
  if (!draft.title) return problem("צריך לכתוב מה המשימה.", "#title");
  if (draft.remind && (!draft.remind.date || !draft.remind.time)) return problem("חסרים יום או שעה לתזכורת.", "#title");
  return true;
}
function store() {
  const t = structuredClone(draft), old = state.tasks.find((x) => x.id === t.id);
  delete t.isNew;
  delete t.typing;
  // a reminder that was moved has to ring again
  if (old?.remind && t.remind && ["date", "time", "daily"].some((k) => (old.remind[k] ?? false) !== (t.remind[k] ?? false))) {
    delete t.remind.shown;
    delete t.remind.again;
  }
  if (old) state.tasks[state.tasks.indexOf(old)] = t; else state.tasks.push(t);
  return save();
}
async function toCalendar() {
  if (!ready() || !store()) return;
  draft.isNew = false;
  render();
  redraw();
  const file = new File([calendarFile(draft, new Date())], "reminder.ics", { type: "text/calendar" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === "AbortError") return; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
}
const FORM = {
  close: () => sheet.close(),
  calendar: toCalendar,
  priority: (n) => { draft.priority = n; redraw(`.prio .p${n}`); },
  add: () => { addStep(); redraw("#new-step"); },
  remove: (n) => { draft.steps.splice(n, 1); redraw(); },
  up: (n) => { draft.steps.splice(n - 1, 0, ...draft.steps.splice(n, 1)); redraw(); },
  delete: () => {
    const undo = undoable(), id = draft.id;
    state.tasks = state.tasks.filter((t) => t.id !== id);
    save();
    sheet.close();
    render();
    toast("המשימה נמחקה", undo);
  },
};
sheet.addEventListener("click", (e) => {
  if (e.target === sheet) return sheet.close();
  const b = e.target.closest("[data-form]");
  if (!b) return;
  readDraft();
  FORM[b.dataset.form](Number(b.dataset.n));
});
sheet.addEventListener("change", (e) => {
  if (e.target.id !== "remind") return;
  readDraft();
  if (e.target.checked) {
    // the next round hour, or tomorrow morning when it is late
    const at = new Date(), h = at.getHours() + 1;
    if (h > 21) at.setDate(at.getDate() + 1);
    draft.remind = { date: dayKey(at), time: `${String(h > 21 || h < 8 ? 9 : h).padStart(2, "0")}:00`, daily: false };
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission().catch(() => {});
  } else delete draft.remind;
  redraw("#remind");
});
sheet.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || e.target.id !== "new-step") return;
  e.preventDefault();
  readDraft();
  FORM.add();
});
sheet.addEventListener("submit", (e) => {
  if (e.target.id !== "task-form") return;
  e.preventDefault();
  if (!ready() || !store()) return;
  sheet.close();
  render();
  toast(draft.isNew ? "נכנס לרשימה. כבר לא צריך לזכור את זה" : "נשמר");
});

const find = (id) => state.tasks.find((t) => t.id === id);
const ACTIONS = {
  tab: (d) => { tab = d.tab; render(); scrollTo(0, 0); },
  add: (d) => openSheet(null, d.day),
  day: (d) => { picked = d.day; render(); },
  month: (d) => {
    if (d.to === "now") { month = today().slice(0, 7); picked = today(); return render(); }
    const [y, m] = month.split("-").map(Number), at = new Date(y, m - 1 + Number(d.to), 1);
    month = dayKey(at).slice(0, 7);
    picked = month === today().slice(0, 7) ? today() : dayKey(at);
    render();
  },
  edit: (d) => openSheet(find(d.id)),
  done: (d) => { const t = find(d.id); complete(t, nextStep(t)); },
  later: (d) => {
    const n = Math.max(0, ...state.tasks.map((t) => (t.later?.day === today() ? t.later.n : 0)));
    find(d.id).later = { day: today(), n: n + 1 };
    save();
    render();
  },
  toggle: (d) => {
    const t = find(d.id), s = t.steps.find((x) => x.id === d.step), what = s ?? t;
    if (!what.done) return complete(t, s);
    what.done = false;
    save();
    render();
  },
};
Object.assign(ACTIONS, meds.actions);
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-do]");
  if (b) ACTIONS[b.dataset.do](b.dataset);
});

// ---- reminders while the app is open; the phone's calendar covers the rest
async function remindNow() {
  if (sheet.open || !$("#party").hidden) return;
  const t = dueReminders(state.tasks, new Date())[0];
  if (!t) return;
  t.remind.shown = today();
  delete t.remind.again;
  save();
  draft = null;
  const id = t.id, s = nextStep(t), body = s ? `הצעד הבא: ${s.title}` : "מתאים לך עכשיו?";
  sheet.innerHTML = `<div class="alarm"><span class="ring">${icon("bell")}</span><p class="label">הגיע הזמן</p><h2>${html(t.title)}</h2><p>${html(body)}</p>
    <button class="big" data-alarm="done">${icon("check")}סיימתי</button><button class="soft" data-alarm="hour">להזכיר שוב בעוד שעה</button><button class="quiet" data-alarm="close">ראיתי, תודה</button></div>`;
  sheet.showModal();
  sheet.querySelectorAll("[data-alarm]").forEach((b) => (b.onclick = () => {
    sheet.close();
    const now = find(id);
    if (b.dataset.alarm === "done") complete(now, nextStep(now));
    if (b.dataset.alarm === "hour") { now.remind.again = Date.now() + 36e5; save(); }
  }));
  if (document.hidden && "Notification" in window && Notification.permission === "granted") {
    const reg = await navigator.serviceWorker?.getRegistration();
    reg?.showNotification(t.title, { body, icon: "icon-192.png", tag: id, dir: "rtl", lang: "he" });
  }
}
let shownDay = today();
function tick() {
  if (shownDay !== today()) { shownDay = today(); render(); }
  remindNow();
}
setInterval(tick, 15e3);
document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
render();
tick();
navigator.serviceWorker?.register("sw.js").catch(() => {});
navigator.storage?.persist?.().catch(() => {});
