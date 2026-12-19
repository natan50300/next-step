// Pure rules: no screen, no storage. Dates are local "YYYY-MM-DD", times are "HH:MM".
const pad = (n) => String(n).padStart(2, "0");
export const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const timeKey = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const noon = (key) => new Date(`${key}T12:00:00`);
export const daysBetween = (from, to) => Math.round((noon(to) - noon(from)) / 864e5);

export const isDone = (t) => (t.steps.length ? t.steps.every((s) => s.done) : t.done);
/** What to do now: the first open step, or the task itself when it has no steps. */
export const nextStep = (t) => t.steps.find((s) => !s.done) ?? null;

/** Higher comes first: priority, then how close the date is, then how long it has waited. */
export function score(t, today) {
  let s = t.priority * 100;
  if (t.due) {
    const left = daysBetween(today, t.due);
    s += left < 0 ? 250 : left === 0 ? 220 : left === 1 ? 160 : left <= 3 ? 110 : left <= 7 ? 50 : 0;
  }
  return s + Math.min(60, Math.max(0, daysBetween(t.created, today)) * 4);
}
/** Open tasks in the order to do them. "Not now" sends a task to the end, for today only. */
export function ordered(tasks, today) {
  const later = (t) => (t.later?.day === today ? t.later.n : 0);
  return tasks.filter((t) => !isDone(t)).sort((a, b) =>
    later(a) - later(b) || score(b, today) - score(a, today) || a.created.localeCompare(b.created));
}

/** Reminders whose time has come and that were not shown yet. */
export function dueReminders(tasks, now) {
  const today = dayKey(now), time = timeKey(now);
  return tasks.filter((t) => {
    const r = t.remind;
    if (!r || isDone(t) || r.date > today) return false;
    if (r.again) return r.again <= now.getTime(); // asked to be reminded again in an hour
    if (!r.daily) return !r.shown && (r.date < today || r.time <= time);
    return r.time <= time && (r.shown ?? "") < today;
  });
}

const esc = (s) => s.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");
// calendar files allow 75 bytes in a line, and a Hebrew letter takes two
function fold(line) {
  const out = [];
  let cur = "", size = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (size + n > 73) { out.push(cur); cur = " "; size = 1; }
    cur += ch; size += n;
  }
  return [...out, cur].join("\r\n");
}
/** A calendar file with an alarm, so the phone itself reminds even when the app is closed. */
export function calendarFile(t, now) {
  const { date, time, daily } = t.remind;
  const at = `${date.replaceAll("-", "")}T${time.replace(":", "")}00`;
  const step = nextStep(t);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//next-step//HE", "BEGIN:VEVENT",
    `UID:${t.id}@next-step`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, "")}`,
    `DTSTART:${at}`, "DURATION:PT15M", `SUMMARY:${esc(t.title)}`,
    ...(step ? [`DESCRIPTION:${esc("הצעד הבא: " + step.title)}`] : []),
    ...(daily ? ["RRULE:FREQ=DAILY;COUNT=14"] : []),
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(t.title)}`, "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].map(fold).join("\r\n") + "\r\n";
}

export const TILES = 6;
/** One finished step opens one piece. Returns the finished picture's number, or null. */
export function reveal(state, sceneCount, today) {
  state.open += 1;
  if (state.open < TILES) return null;
  const scene = state.scene;
  state.album.unshift({ scene, day: today });
  state.scene = (scene + 1) % sceneCount;
  state.open = 0;
  return scene;
}
