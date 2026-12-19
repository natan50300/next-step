// The hidden pictures, drawn in code: each is a 360x270 illustration.
function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const c = (x, y, r, f, o = 1) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${f}" opacity="${o}"/>`;
const e = (x, y, a, b, f, o = 1) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" opacity="${o}"/>`;
const p = (d, f, o = 1) => `<path d="${d}" fill="${f}" opacity="${o}"/>`;
const l = (d, s, w = 2, o = 1) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;
const cloud = (x, y, k, f = "#fff", o = 0.9) => `<g transform="translate(${x} ${y}) scale(${k})" fill="${f}" opacity="${o}"><ellipse cx="0" cy="0" rx="30" ry="10"/><circle cx="-10" cy="-7" r="11"/><circle cx="7" cy="-10" r="14"/></g>`;
const flower = (x, y, k, f, m = "#FFD166") => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(2)})">${many(5, (i) => `<ellipse cx="0" cy="-6" rx="4" ry="6" fill="${f}" transform="rotate(${i * 72})"/>`)}<circle r="3.2" fill="${m}"/></g>`;
const bird = (x, y, k, s) => l(`M${x - 8 * k} ${y - 3 * k}Q${x - 4 * k} ${y - 7 * k} ${x} ${y}Q${x + 4 * k} ${y - 7 * k} ${x + 8 * k} ${y - 3 * k}`, s, 1.8);
const tree = (x, y, h, f) => p(`M${x} ${y - h}L${x + h * 0.27} ${y - h * 0.5}H${x + h * 0.14}L${x + h * 0.36} ${y}H${x - h * 0.36}L${x - h * 0.14} ${y - h * 0.5}H${x - h * 0.27}Z`, f);

const SCENES = [
  { name: "שקיעה בים", sky: ["#FF9AB5", "#FFD3A8"], draw: (r) =>
    c(180, 150, 62, "#FFE9B8", 0.5) + c(180, 150, 42, "#FFF3D2") + cloud(76, 62, 1.1, "#FFE3EA") + cloud(292, 88, 0.8, "#FFE3EA") + bird(120, 100, 1, "#A8466B") + bird(142, 88, 0.8, "#A8466B") +
    p("M0 152H360V270H0Z", "#D65C8A") + p("M0 178Q60 168 120 178T240 178T360 178V270H0Z", "#B8447A") +
    many(13, (i) => `<rect x="${180 - 34 + r() * 22 - i}" y="${156 + i * 5}" width="${46 + r() * 22}" height="2.4" rx="1.2" fill="#FFE9B8" opacity="${0.85 - i * 0.05}"/>`) +
    p("M236 168H292L282 182H246Z", "#5E1F48") + p("M262 112V164H236Z", "#FFF6EE") + p("M266 122V164H288Z", "#FFD9E2") +
    p("M0 226Q90 204 190 232T360 222V270H0Z", "#FFE0BF") + p("M0 226Q90 204 190 232T360 222V229Q270 240 190 239T0 233Z", "#FFF6EE", 0.8) + flower(52, 250, 0.9, "#F0407F") + flower(74, 258, 0.6, "#FF8FB3") },
  { name: "שדה לבנדר", sky: ["#FBC9DE", "#FFF0DD"], draw: (r) =>
    c(276, 74, 26, "#FFF8E2") + cloud(90, 56, 1) + p("M0 138Q80 92 170 130T360 112V270H0Z", "#CDB2E6") + p("M0 150Q120 126 360 146V270H0Z", "#9F77CE") +
    many(9, (i) => p(`M${180 + (i - 4) * 10} 146L${180 + (i - 4) * 92 - 26} 270H${180 + (i - 4) * 92 + 26}Z`, i % 2 ? "#7C50B4" : "#8E62C4")) +
    many(130, () => { const y = 156 + r() * 114; return c(r() * 360, y, 0.8 + (y - 150) / 50, r() > 0.5 ? "#D9BCF5" : "#F0D9FF", 0.85); }) +
    p("M240 146V116L262 100L284 116V146Z", "#FFF1E4") + p("M234 118L262 96L290 118Z", "#E0577F") + `<rect x="256" y="128" width="12" height="18" rx="6" fill="#B8447A"/>` + tree(306, 148, 44, "#5B7F63") + tree(220, 148, 34, "#6B9173") },
  { name: "כדורים פורחים", sky: ["#8FD0EE", "#FFE6EE"], draw: () => {
    const b = (x, y, k, a, d) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0-44C30-44 42-22 38-2C34 18 12 30 8 40H-8C-12 30-34 18-38-2C-42-22-30-44 0-44Z" fill="${a}"/><path d="M0-44C12-44 17-22 15-2C13 18 5 30 3 40H-3C-5 30-13 18-15-2C-17-22-12-44 0-44Z" fill="${d}"/><path d="M-7 41L-6 52M7 41L6 52" stroke="#7A4A3A" stroke-width="1.5"/><rect x="-8" y="52" width="16" height="11" rx="3" fill="#A8694B"/></g>`;
    return cloud(60, 130, 1.3) + cloud(300, 60, 1.1) + cloud(220, 160, 0.9) + p("M0 206Q90 166 190 202T360 186V270H0Z", "#A9D6A5") + p("M0 232Q120 200 240 230T360 222V270H0Z", "#7DBB86") +
      tree(40, 244, 34, "#4E8F68") + tree(62, 250, 26, "#5BA076") + tree(322, 240, 32, "#4E8F68") + b(122, 92, 1.25, "#E9427D", "#FFC0D3") + b(246, 112, 0.85, "#FFB347", "#FFE2AE") + b(312, 148, 0.5, "#7B5CC6", "#CBB8F2"); } },
  { name: "לילה במדבר", sky: ["#2B1B54", "#B4517F"], draw: (r) =>
    many(80, () => c(r() * 360, r() * 150, 0.5 + r() * 1.3, "#fff", 0.4 + r() * 0.6)) + c(286, 58, 24, "#FFF0CF") + c(277, 52, 21, "#3B2260") + l("M70 34L112 56", "#fff", 1.6, 0.8) + c(112, 56, 2.2, "#fff") +
    p("M0 178Q70 140 150 174T300 150T360 166V270H0Z", "#8C3D6C") + p("M0 206Q100 170 200 206T360 190V270H0Z", "#6A2A5C") + p("M0 238Q130 206 250 238T360 232V270H0Z", "#4A1C49") +
    p("M96 236L130 186L164 236Z", "#FFB86B") + p("M130 186L122 236H140Z", "#6A2A5C") + c(200, 234, 16, "#FFB347", 0.25) + p("M194 238Q190 226 200 216Q210 226 206 238Z", "#FFB347") + p("M197 238Q196 230 200 225Q204 230 203 238Z", "#FFF0CF") + l("M190 240L210 236M190 236L210 240", "#2B1228", 3) },
  { name: "פריחת הדובדבן", sky: ["#CDEBF7", "#FFF1F5"], draw: (r) =>
    p("M96 206L180 84L264 206Z", "#A9B8DC") + p("M180 84L206 122L192 116L180 128L166 115L153 123Z", "#fff") + p("M0 200Q120 180 360 200V270H0Z", "#A7D7B0") + p("M0 226H360V270H0Z", "#8CCDE4") +
    many(8, (i) => l(`M${20 + r() * 300} ${234 + i * 4}h${14 + r() * 26}`, "#fff", 1.6, 0.6)) +
    p("M214 234Q266 190 318 234H308Q266 204 224 234Z", "#D63B5C") + l("M240 212V222M266 204V215M292 212V222", "#B02A4A", 3) + l("M-6 196Q34 130 48 70M30 136Q72 110 122 108M42 96Q80 66 128 50M44 84Q30 48 4 30", "#70463F", 7) +
    many(95, () => { const a = [[48, 60], [118, 106], [126, 50], [10, 34], [78, 78], [62, 124]][Math.floor(r() * 6)]; return c(a[0] + (r() - 0.5) * 70, a[1] + (r() - 0.5) * 46, 4 + r() * 7, ["#FFB3CB", "#FF8FB3", "#FFD3E0"][Math.floor(r() * 3)], 0.95); }) +
    many(16, () => e((60 + r() * 290).toFixed(1), (110 + r() * 140).toFixed(1), 3, 1.8, "#FF8FB3", 0.9)) },
  { name: "אגם ביער", sky: ["#FFC8B8", "#FFF2DC"], draw: (r) =>
    c(96, 84, 22, "#FFF8E2") + p("M0 160L70 84L128 142L196 66L286 150L324 112L360 148V190H0Z", "#B392C4") + p("M196 66L222 92L206 90L194 102L180 84Z", "#FFF4F0") + p("M0 176H360V270H0Z", "#83BFC9") + p("M0 176L70 236L128 190L196 250L286 184L324 214L360 186V176Z", "#6FA6BC", 0.6) +
    many(19, (i) => tree(i * 20, 182 + (i % 3) * 2, 34 + r() * 30, i % 2 ? "#3F7F70" : "#55977F")) + many(9, (i) => l(`M${r() * 320} ${198 + i * 6}h${16 + r() * 34}`, "#fff", 1.6, 0.5)) +
    p("M206 224H280L268 238H218Z", "#C2416B") + l("M232 206L262 244", "#7A4A3A", 3) + p("M0 250Q60 232 120 270H0Z", "#4E8F68") + flower(26, 252, 0.8, "#FF8FB3") + flower(52, 258, 0.65, "#FFF3D2") },
  { name: "אי עם דקלים", sky: ["#7FD3EA", "#FFF3DA"], draw: (r) =>
    c(292, 60, 26, "#FFE08A") + cloud(84, 58, 1.1) + p("M0 146H360V270H0Z", "#4FBFC9") + p("M0 182Q90 172 180 182T360 180V270H0Z", "#39A7B8") + many(10, (i) => l(`M${r() * 330} ${156 + i * 9}h${14 + r() * 26}`, "#fff", 1.8, 0.55)) +
    e(176, 218, 122, 24, "#F6D9A2") + e(176, 213, 112, 18, "#FFE9BE") +
    [[146, 210, 128, 104], [196, 212, 222, 124]].map(([x, y, a, b]) => l(`M${x} ${y}Q${(x + a) / 2 + (a > x ? -10 : 10)} ${(y + b) / 2} ${a} ${b}`, "#95624A", 8) +
      [[-46, 14], [-34, -20], [0, -32], [34, -20], [46, 14]].map(([u, v]) => p(`M${a} ${b}Q${a + u * 0.5} ${b + v - 12} ${a + u} ${b + v}Q${a + u * 0.45} ${b + v * 0.4 + 2} ${a} ${b}Z`, u % 4 ? "#3F9A6B" : "#54B27F")).join("")).join("") +
    p("M92 212L112 172L132 212Z", "#E9427D") + p("M112 172L106 212H119Z", "#FFC0D3") + l("M112 168V216", "#7A4A3A", 2.4) },
  { name: "אחו פורח", sky: ["#FFD6E4", "#FFF8EC"], draw: (r) =>
    c(70, 66, 25, "#FFE9B8") + cloud(246, 54, 1.2) + l("M196 176A92 92 0 0 1 380 176", "#FF8FB3", 8, 0.5) + l("M206 176A82 82 0 0 1 370 176", "#FFD166", 8, 0.5) + l("M216 176A72 72 0 0 1 360 176", "#8FD0EE", 8, 0.5) +
    p("M0 168Q100 126 210 160T360 144V270H0Z", "#B5DDA6") + p("M0 196Q120 166 250 194T360 186V270H0Z", "#8CC98D") +
    many(60, () => { const x = r() * 360, y = 200 + r() * 64, k = 0.35 + ((y - 196) / 64) * 0.8; return l(`M${x.toFixed(1)} ${y.toFixed(1)}v${(12 * k).toFixed(1)}`, "#5B9F68", 1.6) + flower(x, y, k, ["#F0407F", "#FF8FB3", "#ffffff", "#B28AE0", "#FFB347"][Math.floor(r() * 5)], "#FFE08A"); }) +
    `<g transform="translate(176 118) rotate(-14)">${e(-9, -5, 9, 12, "#E9427D")}${e(9, -5, 9, 12, "#E9427D")}${e(-7, 8, 6, 8, "#FF8FB3")}${e(7, 8, 6, 8, "#FF8FB3")}${e(0, 0, 2, 11, "#5E1F48")}</g>` },
];

export const COUNT = SCENES.length;
export const sceneName = (i) => SCENES[i].name;
let uses = 0;
export function scene(i) {
  const s = SCENES[i], id = `sky${++uses}`;
  return `<svg class="scene" viewBox="0 0 360 270" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${s.name}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${s.sky[0]}"/><stop offset=".72" stop-color="${s.sky[1]}"/></linearGradient></defs><rect width="360" height="270" fill="url(#${id})"/>${s.draw(rnd(i * 977 + 11))}</svg>`;
}
