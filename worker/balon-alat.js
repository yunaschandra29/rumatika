/* RUMATIKA — alat bersama pembuat soal Balap Kelas */
export const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const P = (...a) => a[Math.floor(Math.random() * a.length)];
export const kocok = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* bilangan bergaya Indonesia: koma desimal, titik ribuan , tanda minus sungguhan */
export const N = (x) => { const [u, d] = String(Math.abs(Math.round(x * 1e6) / 1e6)).split("."); return (x < 0 ? "−" : "") + (u.replace(/\B(?=(\d{3})+$)/g, ".")) + (d ? "," + d : ""); };
export const RP = (x) => "Rp" + String(x).replace(/\B(?=(\d{3})+$)/g, ".");
export const S = (x) => (x < 0 ? " − " : " + ") + N(Math.abs(x));
export const X = (a, v = "x") => (a === 1 ? v : a === -1 ? "−" + v : N(a) + v);
export const pk = (n) => String(n).replace("-", "⁻").replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);
export const T = (x, y) => `(${N(x)}, ${N(y)})`;
export const fpb = (a, b) => (b ? fpb(b, a % b) : Math.abs(a));
export const kpk = (a, b) => a * b / fpb(a, b);
/* pecahan paling sederhana, ditulis a/b (atau bilangan bulat) */
export const F = (a, b) => { const g = fpb(a, b); return b / g === 1 ? N(a / g) : `${a / g}/${b / g}`; };
