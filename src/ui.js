import { FNT, SPR, drawText } from './assets.js';
import { SETTINGS, saveSettings, resolution } from './settings.js';
import { tr } from './i18n.js';

// ============================================================================
//  Todo lo que va FUERA del área de combate (640x480): título y "ESC".
//  Se dibuja con las fuentes del juego y escala con la resolución elegida en Options.
// ============================================================================
const GUTTER = 130, TOP = 46, BOTTOM = 102;          // márgenes alrededor del combate (en píxeles del juego)

// Texto con fuente bitmap del juego en su propio <canvas> (nítido al escalar)
function textCanvas(lines, font, { color = '#fff', lh = 15, extra } = {}) {
  const f = FNT[font], widths = lines.map(l => drawText(document.createElement('canvas').getContext('2d'), font, l, 0, 0));
  const c = document.createElement('canvas');
  c.width = Math.max(1, ...widths) + 2; c.height = lh * lines.length;
  const g = c.getContext('2d');
  lines.forEach((l, i) => drawText(g, font, l, 0, i * lh, { color: typeof color === 'function' ? color(i) : color }));
  if (extra) extra(g);
  c.className = 'px';
  return c;
}
function el(tag, cls, parent) { const e = document.createElement(tag); if (cls) e.className = cls; (parent || document.body).appendChild(e); return e; }
function place(e, x, y, w, h) { Object.assign(e.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); }

let parts = null, K = 1;

export function buildUI() {
  parts = {};
  refreshTexts();
  addEventListener('resize', layout);
}

// Textos de alrededor del combate (solo inglés)
export function refreshTexts() {
  if (!parts) return;
  const p = parts;
  document.documentElement.lang = 'en';
  for (const k of ['title', 'esc']) if (p[k]) p[k].remove();
  p.title = textCanvas(['UNDERTALE BATTLES'], 'fnt_main', { lh: 30 });
  document.body.appendChild(p.title); p.title.classList.add('ui');
  p.esc = textCanvas([tr('Press ESC to return to the menu')], 'fnt_maintext', { color: '#808080' });
  document.body.appendChild(p.esc); p.esc.classList.add('ui');
  layout();
}

// Coloca el combate y todo lo de alrededor según el tamaño de la ventana y la resolución elegida
export function layout() {
  const cv = document.getElementById('game');
  const full = Math.min(innerWidth / (640 + GUTTER * 2), innerHeight / (480 + TOP + BOTTOM));
  K = full * resolution().scale;
  const W = 640 * K, H = 480 * K, totalH = (480 + TOP + BOTTOM) * K;
  const x0 = (innerWidth - W) / 2, y0 = Math.max(0, (innerHeight - totalH) / 2) + TOP * K;
  place(cv, x0, y0, W, H);
  // El lienzo se dibuja a la resolución real de la pantalla (no a 640x480 estirado): los píxeles del juego
  // salen nítidos y del mismo tamaño, y el texto reducido del menú no se deforma. Todo se sigue dibujando
  // en coordenadas 640x480 gracias a la escala del contexto.
  const k = Math.min(3, Math.max(1, W * (window.devicePixelRatio || 1) / 640));
  const bw = Math.round(640 * k), bh = Math.round(480 * k);
  if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
  const g = cv.getContext('2d'); g.setTransform(bw / 640, 0, 0, bh / 480, 0, 0); g.imageSmoothingEnabled = false;
  if (!parts) return;
  const p = parts;
  sizeCanvas(p.title, K * 1.1); p.title.style.left = (innerWidth - p.title.width * K * 1.1) / 2 + 'px'; p.title.style.top = y0 - 38 * K + 'px';
  sizeCanvas(p.esc, K); p.esc.style.left = (innerWidth - p.esc.width * K) / 2 + 'px'; p.esc.style.top = y0 + H + 86 * K + 'px';
  updateUI();
}

function sizeCanvas(c, s) { c.style.width = c.width * s + 'px'; c.style.height = c.height * s + 'px'; }

// Qué se ve en cada momento (el "ESC" solo en combate)
export function updateUI() {
  if (!parts) return;
  const inBattle = !!window.battle;              // en combate: solo "ESC"; en el menú: título
  parts.esc.style.display = inBattle ? 'block' : 'none';
  for (const e of [parts.title]) e.style.display = inBattle ? 'none' : 'block';
}

// Funciones vacías para compatibilidad con main.js
export function refreshVolume() {}
