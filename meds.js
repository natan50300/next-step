// The medicine cabinet: the tab, the card on the today screen, and the add and edit sheet.
import { daysBetween } from "./logic.js";
import { alerts, medStatus, parseLabel, timeWords } from "./meds-logic.js";
import { readPhoto } from "./ocr.js";

const PHOTOS = "next-step.photos";
const AFTER = [[0, "לא כתוב"], [7, "7 ימים"], [14, "14 ימים"], [28, "28 ימים"], [90, "3 חודשים"], [180, "6 חודשים"]];
const GROUPS = [["gone", "כבר לא בתוקף", "כדאי להחזיר לבית מרקחת."], ["soon", "נגמרת בקרוב"], ["ok", "בתוקף"], ["none", "בלי תאריך"]];
const BOTTLE = `<svg class="empty-art" viewBox="0 0 220 130" aria-hidden="true"><circle cx="166" cy="34" r="20" fill="#FFD9A0"/><rect x="74" y="14" width="56" height="20" rx="7" fill="#C2185B"/><rect x="64" y="34" width="76" height="90" rx="18" fill="#F58BB0"/><rect x="64" y="60" width="76" height="40" fill="#FFF5F8"/><path d="M102 69v22M91 80h22" stroke="#E0457F" stroke-width="7" stroke-linecap="round"/><g transform="rotate(-32 172 104)"><rect x="148" y="93" width="48" height="22" rx="11" fill="#FFC2D6"/><path d="M172 93h13a11 11 0 0 1 0 22h-13z" fill="#E0457F"/></g></svg>`;

export function medicines({ state, save, render, toast, undoable, icon, html, today, newId, sheet }) {
  const $ = (s) => sheet.querySelector(s);
  let draft = null, run = 0, filter = "";

  // ---- photos are kept apart from the state, so the undo copies stay small
  let photos = {};
  try { photos = JSON.parse(localStorage.getItem(PHOTOS)) ?? {}; } catch { /* start without photos */ }
  function writePhotos(next) {
    try {
      localStorage.setItem(PHOTOS, JSON.stringify(next));
      photos = next;
      return true;
    } catch {
      toast("לא הצלחתי לשמור. ייתכן שאין מקום בטלפון.");
      return false;
    }
  }
  // only when the app opens, so that undoing a delete still has its photo
  const kept = Object.entries(photos).filter(([id]) => state().meds.some((m) => m.id === id));
  if (kept.length < Object.keys(photos).length) writePhotos(Object.fromEntries(kept));

  // ---- the tab
  const fullDate = (key) => new Date(`${key}T12:00:00`).toLocaleDateString("he-IL", { day: "numeric", month: "long", year: "numeric" });
  const nearDate = (key) => (key.slice(0, 4) === today().slice(0, 4) ? fullDate(key).replace(/ \d{4}$/, "") : fullDate(key));
  const thumb = (src) => (src ? `<img src="${html(src)}" alt="">` : icon("meds"));
  function card(m) {
    const s = medStatus(m, today());
    const line = s.reason === "opened" ? `נפתחה ב-${nearDate(m.opened)} · טובה עד ${nearDate(s.end)}`
      : s.end ? `בתוקף עד ${fullDate(s.end)}` : m.opened ? `נפתחה ב-${nearDate(m.opened)}` : "";
    return `<article class="med ${s.level}"><button class="med-main" data-do="med-edit" data-id="${m.id}"><span class="med-thumb">${thumb(m.photo && photos[m.id])}</span>
      <span class="med-text"><b>${html(m.name)}</b><span class="med-tags"><span class="chip">${html(m.who)}</span>${m.count > 1 ? `<span class="chip" dir="ltr">×${m.count}</span>` : ""}</span>
      <span class="med-left"><i></i>${s.end ? timeWords(s.left) : "אין תאריך"}</span>${line ? `<small>${line}</small>` : ""}</span></button>
      ${m.opened || s.level === "gone" ? "" : `<button class="med-opened" data-do="med-opened" data-id="${m.id}">פתחתי עכשיו</button>`}</article>`;
  }
  function view() {
    const { meds, people } = state();
    const head = `<header class="row"><h1>ארון התרופות</h1><button class="add" data-do="med-add" aria-label="תרופה חדשה">${icon("plus")}</button></header>`;
    if (!meds.length) return `${head}<section class="empty">${BOTTLE}<p>מצלמים תרופה, והאפליקציה זוכרת עד מתי היא טובה.</p><button class="big" data-do="med-add">${icon("camera")}לצלם תרופה</button><button class="soft" data-do="med-add" data-manual="1">${icon("pen")}להקליד ביד</button></section>`;
    if (!people.includes(filter)) filter = "";
    const packs = meds.reduce((n, m) => n + m.count, 0);
    const shown = meds.filter((m) => !filter || m.who === filter).map((m) => ({ m, s: medStatus(m, today()) }))
      .sort((a, b) => a.s.end.localeCompare(b.s.end) || a.m.name.localeCompare(b.m.name));
    const groups = GROUPS.map(([level, title, note]) => {
      const list = shown.filter((x) => x.s.level === level);
      return list.length ? `<h3>${title}</h3>${note ? `<p class="line med-note">${note}</p>` : ""}${list.map((x) => card(x.m)).join("")}` : "";
    }).join("");
    const chips = people.length > 1 ? `<div class="picks med-filter">${["", ...people].map((p, i) => `<button data-do="med-who" data-n="${i - 1}" aria-pressed="${filter === p}">${p ? html(p) : "כולם"}</button>`).join("")}</div>` : "";
    return `${head}<p class="line">${meds.length === 1 ? "תרופה אחת בבית" : `${meds.length} תרופות בבית`}${packs !== meds.length ? ` · ${packs} אריזות` : ""}</p>${chips}
      ${groups || '<p class="line">אין כאן תרופות.</p>'}<p class="hint med-foot">התאריכים כאן לעזרה. בספק, שואלים רוקח.</p>`;
  }
  /** A small card on the today screen, only when something needs attention. */
  function notice() {
    const { gone, week } = alerts(state().meds, today());
    const text = (list, one, many) => (!list.length ? "" : `<b>${list.length === 1 ? `תרופה אחת ${one}: ${html(list[0].name)}` : `${list.length} תרופות ${many}`}</b>`);
    if (!gone.length && !week.length) return "";
    return `<button class="med-alert" data-do="tab" data-tab="meds"><span class="dot p2">${icon("meds")}</span><span>${text(gone, "כבר לא בתוקף", "כבר לא בתוקף")}${text(week, "נגמרת השבוע", "נגמרות השבוע")}<small>לארון התרופות</small></span></button>`;
  }

  // ---- the sheet: choosing a photo, reading it, the form
  const fileInput = (camera) => `<input class="file" type="file" accept="image/*" ${camera ? 'capture="environment"' : ""} data-file>`;
  const top = (title) => `<div class="row"><h2>${title}</h2><button type="button" class="round" data-med="close" aria-label="סגירה">${icon("close")}</button></div>`;
  function start(m, manual) {
    run++;
    draft = m ? { ...m, isOpen: !!m.opened, thumb: (m.photo && photos[m.id]) || "" }
      : { id: newId(), name: "", who: filter || state().people[0], expiry: "", opened: "", afterOpen: 0, count: 1, note: "", added: today(), isOpen: false, thumb: "", isNew: true };
    draft.marks = {};
    draft.custom = !AFTER.some(([n]) => n === draft.afterOpen);
    if (m || manual) drawForm(); else drawChooser();
    sheet.showModal();
    sheet.scrollTop = 0;
    (manual ? $("#m-name") : sheet).focus();
  }
  function drawChooser() {
    sheet.innerHTML = `<div class="med-flow">${top("תרופה חדשה")}<p class="line">מצלמים מקרוב את הצד שכתובים בו השם והתאריך.</p>
      <label class="big">${icon("camera")}לצלם את התרופה${fileInput(true)}</label><label class="soft">${icon("album")}לבחור מהגלריה${fileInput(false)}</label>
      <p class="or">או</p><button type="button" class="soft" data-med="manual">${icon("pen")}להקליד ביד, בלי תמונה</button></div>`;
  }
  async function read(file) {
    readForm();
    const mine = ++run, mineStill = () => mine === run && sheet.open;
    sheet.innerHTML = `<div class="med-flow">${top("רק רגע")}<div class="scan"><span class="med-thumb">${icon("meds")}</span><i></i></div>
      <p class="reading" role="status">קוראת את התווית…</p><div class="bar"><i></i></div><p class="hint">בפעם הראשונה זה לוקח קצת יותר.</p></div>`;
    sheet.scrollTop = 0;
    const result = await readPhoto(file, {
      onThumb: (src) => { if (mineStill()) $(".scan .med-thumb").innerHTML = thumb(src); },
      onProgress: (p) => { if (mineStill()) $(".bar i").style.width = `${Math.round(p * 100)}%`; },
    });
    if (!mineStill()) return; // closed while reading
    const found = parseLabel(result.text, today());
    if (result.thumb) Object.assign(draft, { thumb: result.thumb, newPhoto: true });
    draft.marks = {};
    // a name that is already saved stays
    if (found.name && (draft.isNew || !draft.name)) { draft.name = found.name; draft.marks.name = true; }
    if (found.expiry) { draft.expiry = found.expiry; draft.marks.expiry = true; }
    draft.failed = !found.name && !found.expiry;
    drawForm();
    sheet.scrollTop = 0;
    sheet.focus();
  }
  const mark = (field) => (draft.marks[field] ? '<small class="from-photo">מהתמונה, כדאי לבדוק</small>' : "");
  const pick = (action, n, on, label) => `<button type="button" role="radio" aria-checked="${on}" data-med="${action}" data-n="${n}">${label}</button>`;
  function drawForm() {
    const d = draft;
    const opened = !d.isOpen ? "" : `<div class="remind"><label class="field first"><span>נפתחה ב-</span><input id="m-opened" type="date" max="${today()}" value="${d.opened}"></label>
      <p class="cap">כמה זמן טובה אחרי פתיחה?</p><div class="picks" role="radiogroup" aria-label="כמה זמן טובה אחרי פתיחה">${AFTER.map(([n, label]) => pick("after", n, !d.custom && d.afterOpen === n, label)).join("")}${pick("other", 0, d.custom, "אחר")}</div>
      ${d.custom ? `<label class="field"><span>מספר ימים</span><input id="m-days" type="number" inputmode="numeric" min="1" max="3650" value="${d.afterOpen || ""}"></label>` : ""}
      <p class="hint">כתוב בעלון או על האריזה. טיפות עיניים: בדרך כלל 28 ימים.</p></div>`;
    sheet.innerHTML = `<form id="med-form" novalidate>${top(d.isNew ? "תרופה חדשה" : "עריכת תרופה")}
      <div class="med-photo">${d.thumb ? `<img src="${html(d.thumb)}" alt="התמונה של התרופה">` : ""}<label class="retake">${icon("camera")}${d.thumb ? "צילום מחדש" : "להוסיף תמונה"}${fileInput(true)}</label></div>
      ${d.failed ? '<p class="failed">לא הצלחתי לקרוא את התווית. אפשר למלא ביד.</p>' : ""}
      <label class="field"><span>שם התרופה</span>${mark("name")}<input id="m-name" data-mark="name" maxlength="60" autocomplete="off" value="${html(d.name)}"></label><p class="error" id="error" role="alert"></p>
      <p class="cap">של מי?</p><div class="picks" role="radiogroup" aria-label="של מי">${state().people.map((p, i) => pick("who", i, d.who === p, html(p))).join("")}<button type="button" data-med="newname">+ עוד שם</button></div>
      ${d.adding ? '<div class="edit-step new name-row"><input id="m-person" maxlength="30" autocomplete="off" enterkeyhint="done" aria-label="שם" placeholder="איזה שם?"><button type="button" data-med="addname" aria-label="להוסיף שם">' + icon("plus") + "</button></div>" : ""}
      <label class="field"><span>${icon("date")}בתוקף עד</span>${mark("expiry")}<input id="m-expiry" data-mark="expiry" type="date" value="${d.expiry}"></label>
      <label class="switch"><span>כבר פתוחה?</span><input id="m-open" type="checkbox" role="switch" ${d.isOpen ? "checked" : ""}></label>${opened}
      <div class="stepper"><p class="cap">כמה יש בבית?</p><div><button type="button" class="round" data-med="count" data-n="-1" aria-label="פחות">−</button><output>${d.count}</output><button type="button" class="round" data-med="count" data-n="1" aria-label="עוד">+</button><span>אריזות</span></div></div>
      <label class="field"><span>הערה <small>לא חובה</small></span><input id="m-note" maxlength="120" autocomplete="off" placeholder="למשל: 5 מ״ל, פעמיים ביום" value="${html(d.note)}"></label>
      <button class="big" type="submit">שמירה</button>${d.isNew ? "" : `<button type="button" class="quiet" data-med="delete">${icon("trash")}מחיקת התרופה</button>`}</form>`;
  }
  function readForm() {
    if (!draft || !$("#med-form")) return;
    draft.name = $("#m-name").value;
    draft.expiry = $("#m-expiry").value;
    draft.note = $("#m-note").value;
    if ($("#m-opened")) draft.opened = $("#m-opened").value;
    if ($("#m-days")) draft.afterOpen = Math.max(0, Math.round(Number($("#m-days").value) || 0));
  }
  function redraw(focus) {
    const y = sheet.scrollTop;
    drawForm();
    sheet.scrollTop = y;
    if (focus) $(focus)?.focus({ preventScroll: true });
  }
  function addPerson() {
    const name = $("#m-person")?.value.trim();
    draft.adding = false;
    if (!name) return;
    if (!state().people.includes(name)) { state().people.push(name); save(); }
    draft.who = name;
  }
  function problem(text, field) {
    $("#error").textContent = text;
    $(field)?.focus();
  }
  function submit() {
    readForm();
    addPerson(); // a name that was typed and not added yet
    const name = draft.name.trim();
    const bad = !name ? ["צריך לכתוב את שם התרופה.", "#m-name"]
      : draft.isOpen && !draft.opened ? ["מתי היא נפתחה?", "#m-opened"]
        : draft.isOpen && daysBetween(today(), draft.opened) > 0 ? ["תאריך הפתיחה לא יכול להיות בעתיד.", "#m-opened"] : null;
    if (bad) { redraw(); return problem(...bad); }
    const { isNew, isOpen, thumb: src, newPhoto, marks, custom, failed, adding, ...med } = draft;
    Object.assign(med, { name, note: med.note.trim(), opened: isOpen ? med.opened : "", afterOpen: isOpen ? med.afterOpen : 0 });
    const stored = newPhoto && writePhotos({ ...photos, [med.id]: src });
    med.photo = stored || !!med.photo;
    const list = state().meds, at = list.findIndex((m) => m.id === med.id);
    if (at < 0) list.push(med); else list[at] = med;
    const ok = save();
    sheet.close();
    render();
    if (ok && (!newPhoto || stored)) toast(isNew ? "נכנסה לארון התרופות" : "נשמר");
  }
  const FORM = {
    close: () => sheet.close(),
    manual: () => { drawForm(); $("#m-name").focus(); },
    who: (n) => { draft.who = state().people[n]; redraw(); },
    newname: () => { draft.adding = true; redraw("#m-person"); },
    addname: () => { addPerson(); redraw(); },
    after: (n) => { draft.afterOpen = n; draft.custom = false; redraw(); },
    other: () => { draft.custom = true; redraw("#m-days"); },
    count: (n) => { draft.count = Math.max(1, draft.count + n); redraw(`[data-med=count][data-n="${n}"]`); },
    delete: () => {
      const undo = undoable(), id = draft.id;
      state().meds = state().meds.filter((m) => m.id !== id);
      save();
      sheet.close();
      render();
      toast("התרופה נמחקה", undo);
    },
  };
  sheet.addEventListener("click", (e) => {
    const b = e.target.closest("[data-med]");
    if (!b) return;
    readForm();
    FORM[b.dataset.med](Number(b.dataset.n));
  });
  sheet.addEventListener("change", (e) => {
    if (e.target.matches("[data-file]") && e.target.files[0]) return read(e.target.files[0]);
    if (e.target.id !== "m-open") return;
    readForm();
    draft.isOpen = e.target.checked;
    if (draft.isOpen) draft.opened ||= today();
    redraw("#m-open");
  });
  sheet.addEventListener("input", (e) => {
    const field = e.target.dataset.mark;
    if (!field || !draft?.marks[field]) return;
    delete draft.marks[field]; // corrected by hand
    e.target.parentElement.querySelector(".from-photo")?.remove();
  });
  sheet.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.target.id !== "m-person") return;
    e.preventDefault();
    readForm();
    FORM.addname();
  });
  sheet.addEventListener("submit", (e) => {
    if (e.target.id !== "med-form") return;
    e.preventDefault();
    submit();
  });
  sheet.addEventListener("close", () => { run++; });

  const find = (id) => state().meds.find((m) => m.id === id);
  const actions = {
    "med-add": (d) => start(null, d.manual),
    "med-edit": (d) => start(find(d.id)),
    "med-who": (d) => { filter = state().people[d.n] ?? ""; render(); },
    "med-opened": (d) => {
      const undo = undoable(), m = find(d.id);
      m.opened = today();
      save();
      render();
      toast("רשמתי שנפתחה היום", undo);
    },
  };
  return { view, notice, actions };
}
