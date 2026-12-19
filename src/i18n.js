// Textos en inglés (originales del juego).
import { SETTINGS } from './settings.js';

// No longer using Spanish - only English
export const isES = () => false;

// Objeto de textos de un módulo: siempre devuelve la versión en inglés
export function texts(ns, EN) {
  return EN;
}

// Texto suelto de la interfaz (clave = el texto en inglés)
export function tr(s) {
  return s;
}

// Nombre del jugador ("Player" por defecto)
export const playerName = () => (!SETTINGS.name || SETTINGS.name === 'Player') ? 'Player' : SETTINGS.name;

// Sprite con texto: usa el sprite original (no Spanish variant)
import { SPR } from './assets.js';
export const sprL = n => n;

// Datos de un objeto (nombre, nombre corto y texto al usarlo) en inglés
export const itemL = (key, it) => it;

// Texto con un número: usa el texto en inglés
export const trn = (key, n, en) => en;
