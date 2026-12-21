// The hidden pictures: made with ChatGPT, cut by tools/cut.py, in art/.
const NAMES = [
  "סנטוריני בשקיעה", "מרפסת בפריז", "סמטה בקיוטו", "שדות צבעונים", "פינת קריאה בגשם", "חוף עם שמשייה", "אגם בזריחה", "לבנדר בפרובנס",
  "כדורים פורחים", "תעלה בוונציה", "זוהר צפוני", "חצר במרוקו", "חנות פרחים", "פילאטיס מול הים", "קפה ליד החלון", "גן אדמוניות",
  "רכבת בהרים", "מפל טרופי", "דיונות בשקיעה", "חשמלית בליסבון", "טיילת על הים", "שביל בסתיו", "כפר מושלג", "מגדלור על הצוק",
  "פיקניק באביב", "מרפסת עם אורות", "גן יפני", "שדה חמניות", "לילה של כוכבים", "מתחת לים", "קשת של ורדים", "סירה בזריחה",
];
export const COUNT = NAMES.length;
export const sceneName = (i) => NAMES[i];
export const sceneUrl = (i) => `art/p${String(i + 1).padStart(2, "0")}.jpg`;
export const scene = (i) => `<img class="scene" src="${sceneUrl(i)}" alt="${NAMES[i]}" width="720" height="540" decoding="async">`;
