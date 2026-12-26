// Reads a medicine label on the phone itself: the photo is not sent anywhere.
const LIB = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
const TIMEOUT = 60e3;
let loading;

function library() {
  loading ??= new Promise((done, fail) => {
    if (window.Tesseract) return done(window.Tesseract);
    const s = document.createElement("script");
    s.src = LIB;
    s.onload = () => done(window.Tesseract);
    s.onerror = () => { s.remove(); loading = undefined; fail(new Error("no library")); };
    document.head.append(s);
  });
  return loading;
}
function picture(file) {
  return new Promise((done, fail) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { URL.revokeObjectURL(url); done(img); };
    img.onerror = () => { URL.revokeObjectURL(url); fail(new Error("not a picture")); };
    img.src = url;
  });
}
/** A copy whose longest side is at most `side`. */
function resized(img, side) {
  const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * k);
  c.height = Math.round(img.naturalHeight * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c;
}
// done by hand, because Safari has no canvas filters
function grayscale(canvas) {
  const ctx = canvas.getContext("2d"), data = ctx.getImageData(0, 0, canvas.width, canvas.height), p = data.data;
  for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = (p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114 - 128) * 1.3 + 128;
  ctx.putImageData(data, 0, 0);
  return canvas;
}
async function recognize(canvas, onProgress, job) {
  const lib = await library();
  if (job.over) return "";
  job.worker = await lib.createWorker("eng+heb", 1, {
    logger: (m) => onProgress(m.status === "recognizing text" ? 0.4 + m.progress * 0.6 : m.progress * 0.4),
  });
  if (job.over) { job.worker.terminate(); return ""; }
  // labels are scattered words, not a page: "sparse text" finds the small date line too
  await job.worker.setParameters({ tessedit_pageseg_mode: "11" });
  return (await job.worker.recognize(canvas)).data.text;
}
/** Photo file in, { thumb, text } out. An empty thumb or text means that part did not work. */
export async function readPhoto(file, { onThumb, onProgress }) {
  let img;
  try { img = await picture(file); } catch { return { thumb: "", text: "" }; }
  const thumb = resized(img, 360).toDataURL("image/jpeg", 0.7);
  onThumb(thumb);
  const job = {};
  let timer, text = "";
  try {
    text = await Promise.race([
      recognize(grayscale(resized(img, 1600)), onProgress, job),
      new Promise((_, fail) => { timer = setTimeout(() => fail(new Error("too slow")), TIMEOUT); }),
    ]);
  } catch { /* the form opens anyway and is filled by hand */ }
  clearTimeout(timer);
  job.over = true;
  job.worker?.terminate().catch(() => {});
  return { thumb, text };
}
