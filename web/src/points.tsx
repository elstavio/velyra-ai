import { useEffect, useRef, useState } from 'react';

/** Signature du site : un nuage de points en relief qui se réorganise en formes (logo, message, document, chaîne, coche, globe). */
export type Forme = 'V' | 'message' | 'document' | 'chaine' | 'coche' | 'globe';
const calme = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const alea = (g: number) => () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const TRACES: Record<Exclude<Forme, 'globe'>, (c: CanvasRenderingContext2D) => void> = {
  V: (c) => c.fill(new Path2D('M18 34h48l34 88 34-88h48l-58 132H76z')),
  message: (c) => { c.beginPath(); c.roundRect(20, 36, 160, 104, 30); c.fill(); c.fill(new Path2D('M52 130v44l46-40z')); c.globalCompositeOperation = 'destination-out'; for (const x of [62, 100, 138]) { c.beginPath(); c.arc(x, 88, 11, 0, 7); c.fill(); } },
  document: (c) => { c.fill(new Path2D('M42 18h78l38 38v126H42z')); c.globalCompositeOperation = 'destination-out'; c.fillRect(62, 78, 74, 9); c.fillRect(62, 104, 74, 9); c.fillRect(62, 130, 46, 9); c.fill(new Path2D('M116 18v42h42z')); },
  chaine: (c) => { c.lineWidth = 11; c.strokeStyle = '#000'; c.stroke(new Path2D('M36 148 L78 66 L122 134 L166 50')); for (const [x, y] of [[36, 148], [78, 66], [122, 134], [166, 50]]) { c.beginPath(); c.arc(x, y, 25, 0, 7); c.fill(); } },
  coche: (c) => { c.lineWidth = 32; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#000'; c.stroke(new Path2D('M34 104 L82 150 L168 52')); },
};

/** n points (x, y, z dans [-1, 1]) répartis dans la forme, toujours les mêmes pour une forme donnée. */
function semer(f: Forme, n: number): Float32Array {
  const p = new Float32Array(n * 3); const r = alea(f.length * 7919 + n);
  if (f === 'globe') { for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.399963, q = Math.sqrt(1 - y * y); p.set([Math.cos(a) * q * 0.86, y * 0.86, Math.sin(a) * q * 0.86], i * 3); } return p; }
  const k = document.createElement('canvas'); k.width = k.height = 200; const c = k.getContext('2d', { willReadFrequently: true })!; TRACES[f](c);
  const d = c.getImageData(0, 0, 200, 200).data; const plein: number[] = []; for (let i = 0; i < 40000; i++) if (d[i * 4 + 3] > 128) plein.push(i);
  // Tirage étagé : un point par tranche de surface, sans paquets ni trous.
  for (let i = 0; i < n; i++) { const q = plein[Math.min(plein.length - 1, Math.floor(((i + r()) / n) * plein.length))]; p.set([((q % 200) + r()) / 100 - 1, (Math.floor(q / 200) + r()) / 100 - 1, (r() - 0.5) * 0.34], i * 3); }
  return p;
}

const TENUE = 3400, PASSAGE = 1900;

export function Points({ formes, label }: { formes: Forme[]; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null); const [pause, setPause] = useState(false); const etat = useRef({ pause: false }); etat.current.pause = pause; const cle = formes.join();
  useEffect(() => {
    const el = ref.current!; const c = el.getContext('2d')!; const fixe = calme(); const n = innerWidth < 760 ? 1300 : 3000;
    const S = (cle.split(',') as Forme[]).map((f) => semer(f, n)); const r = alea(5); const retard = Float32Array.from({ length: n }, () => r()), biais = Float32Array.from({ length: n }, () => (r() - 0.5) * 2), taille = Float32Array.from({ length: n }, () => 0.7 + r() * 0.9);
    let L = 0, H = 0, D = 1, img = 0, visible = true, t = fixe ? PASSAGE : 0, avant = 0; const s = { x: 0, y: 0, dx: 0, dy: 0, px: -9e3, py: -9e3 };
    const mesurer = () => { D = Math.min(2, devicePixelRatio || 1); L = el.clientWidth; H = el.clientHeight; el.width = L * D; el.height = H * D; dessiner(); };
    const dessiner = () => {
      c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, L, H);
      const m = Math.min(L, H) * 0.47, X = L / 2, Y = H / 2; const pas = TENUE + PASSAGE; const k = Math.floor(t / pas), local = t - k * pas;
      const B = S[k % S.length], A = k ? S[(k - 1) % S.length] : null; const lacet = (fixe ? -0.35 : Math.sin(t / 2600) * 0.42) + s.dx * 0.5, tangage = s.dy * 0.3; const cy = Math.cos(lacet), sy = Math.sin(lacet), cx = Math.cos(tangage), sx = Math.sin(tangage);
      for (const teinte of [0, 1, 2]) { c.fillStyle = ['#fff', '#aab8ff', '#ff7a5c'][teinte];
        for (let i = teinte === 2 ? 0 : teinte; i < n; i++) {
          if ((i % 23 === 0 ? 2 : i % 4 === 1 ? 1 : 0) !== teinte) continue;
          const u = Math.max(0, Math.min(1, (local - retard[i] * PASSAGE * 0.45) / (PASSAGE * 0.55))); const e = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2; const arc = Math.sin(e * Math.PI); const j = i * 3;
          const ax = A ? A[j] : biais[i] * 2.1, ay = A ? A[j + 1] : (retard[i] - 0.5) * 3, az = A ? A[j + 2] : biais[(i * 7) % n] * 1.4;
          const x = ax + (B[j] - ax) * e + arc * biais[i] * 0.34, y = ay + (B[j + 1] - ay) * e + arc * biais[(i * 3) % n] * 0.34, z = az + (B[j + 2] - az) * e + arc * biais[(i * 5) % n] * 0.7;
          const x1 = x * cy + z * sy, z1 = z * cy - x * sy, y1 = y * cx - z1 * sx, z2 = z1 * cx + y * sx, f = 1 / (1 - z2 * 0.28);
          let px = X + x1 * m * f, py = Y + y1 * m * f; const vx = px - s.px, vy = py - s.py, d2 = vx * vx + vy * vy; if (d2 < 8100) { const d = Math.sqrt(d2) || 1, g = (1 - d / 90) ** 2 * 46; px += (vx / d) * g; py += (vy / d) * g; }
          c.globalAlpha = Math.max(0.3, Math.min(1, 0.8 + z2 * 0.6)) * (A ? 1 : Math.min(1, e * 1.6)); const q = taille[i] * f * (L < 480 ? 1.15 : 1.75); c.beginPath(); c.arc(px, py, q, 0, 6.2832); c.fill();
        } }
      c.globalAlpha = 1;
    };
    const boucle = (h: number) => { img = 0; const dt = avant ? Math.min(50, h - avant) : 16; avant = h; if (!etat.current.pause) t += dt; s.dx += (s.x - s.dx) * 0.06; s.dy += (s.y - s.dy) * 0.06; dessiner(); if (visible) img = requestAnimationFrame(boucle); };
    const lancer = () => { if (!fixe && visible && !img) { avant = 0; img = requestAnimationFrame(boucle); } };
    const bouge = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; const b = el.getBoundingClientRect(); s.px = e.clientX - b.left; s.py = e.clientY - b.top; s.x = (e.clientX / innerWidth) * 2 - 1; s.y = (e.clientY / innerHeight) * 2 - 1; };
    const ro = new ResizeObserver(mesurer); ro.observe(el); const io = new IntersectionObserver(([x]) => { visible = x.isIntersecting; lancer(); }); io.observe(el); if (!fixe) addEventListener('pointermove', bouge, { passive: true });
    return () => { cancelAnimationFrame(img); visible = false; ro.disconnect(); io.disconnect(); removeEventListener('pointermove', bouge); };
  }, [cle]);
  return (<div className="points"><canvas ref={ref} aria-hidden="true" />{label && !calme() && <button type="button" className="pause" aria-pressed={pause} aria-label={label} onClick={() => setPause(!pause)}><svg viewBox="0 0 16 16" aria-hidden="true">{pause ? <path d="M4 2l10 6-10 6z" /> : <path d="M3 2h3.5v12H3zM9.5 2H13v12H9.5z" />}</svg></button>}</div>);
}

/** Pictogrammes de la même famille : une grille 7 × 7 dont les points s'allument l'un après l'autre. */
const GRILLES: Record<string, string> = {
  documents: '1111100100011010001111000001101110110000011111111', agents: '0011100001110000111000000000011111011111111111111', tiktok: '0000001000000100010010001001001010101011111111111',
  reseaux: '1100011110001100111000001000001110011000111100011', marketplace: '0111110111111110101011111111100000110110011111111', api: '0010100010001010000011000000101000001001000100010100',
};
export function Glyphe({ nom }: { nom: string }) {
  return <svg className="glyphe" viewBox="0 0 70 70" aria-hidden="true">{[...GRILLES[nom]].slice(0, 49).map((v, i) => <circle key={i} className={v === '1' ? 'on' : ''} cx={5 + (i % 7) * 10} cy={5 + Math.floor(i / 7) * 10} r="3.6" style={{ transitionDelay: `${((i % 7) + Math.floor(i / 7)) * 28}ms` }} />)}</svg>;
}
