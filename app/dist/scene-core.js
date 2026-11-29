// Silvengard · cena de batalha (puro): terreno, linha de visão, cobertura, luz, visão e movimento.
export const COLS = 30, ROWS = 20, FT = 5;

/** Propriedades por tipo de célula. cover: 'half' dá +2 CA/Des; sight bloqueia a visão. */
export const KINDS = {
  open: {label: 'Aberto', color: null}, road: {label: 'Caminho', color: '#8f7d5c'}, plaza: {label: 'Praça', color: '#9d907a'}, floor: {label: 'Piso', color: '#7d7466'},
  wall: {label: 'Parede', color: '#3b3a37', block: true, sight: true},
  tree: {label: 'Árvore', color: '#1f4a2c', difficult: true, cover: 'half'},
  brush: {label: 'Mato', color: '#3d6b36', difficult: true, light: true},
  rock: {label: 'Rocha', color: '#6b6a64', difficult: true, cover: 'half'},
  fence: {label: 'Cerca', color: '#6a5237', cover: 'half'},
  water: {label: 'Água funda', color: '#2b6f86', difficult: true},
  shallow: {label: 'Água rasa', color: '#4f9bb0', difficult: true},
  hill: {label: 'Ladeira', color: '#7a6c4a', difficult: true},
};
export const kindAt = (scene, x, y) => (x < 0 || y < 0 || x >= scene.cols || y >= scene.rows ? 'wall' : scene.cells[y * scene.cols + x] || 'open');
export const emptyScene = (over = {}) => ({version: 1, id: over.id || `scene-${Date.now()}`, key: over.key || '', name: over.name || 'Cena', cols: COLS, rows: ROWS, ftPerCell: FT, cells: Array(COLS * ROWS).fill('open'), colors: null, ambient: 'bright', lights: [], meta: {}, ...over});

/** Conjuntos "x,y" para consulta rápida. */
export function sceneSets(scene) {
  const blocked = new Set(), difficult = new Set(), half = new Set(), sight = new Set();
  if (!scene) return {blocked, difficult, half, sight};
  for (let y = 0; y < scene.rows; y += 1) for (let x = 0; x < scene.cols; x += 1) {
    const k = KINDS[scene.cells[y * scene.cols + x]]; if (!k) continue; const key = `${x},${y}`;
    if (k.block) blocked.add(key); if (k.sight) sight.add(key); if (k.difficult) difficult.add(key); if (k.cover === 'half') half.add(key);
  }
  return {blocked, difficult, half, sight};
}
/** Compactação (cada cena cabe em poucas centenas de bytes). */
export function packScene(scene) {
  const rle = []; for (const c of scene.cells) { const last = rle[rle.length - 1]; if (last && last[0] === c) last[1] += 1; else rle.push([c, 1]); }
  return {...scene, cells: undefined, rle};
}
export function unpackScene(packed) {
  if (!packed) return null; if (packed.cells) return packed;
  const cells = []; for (const [k, n] of packed.rle || []) for (let i = 0; i < n; i += 1) cells.push(k);
  const {rle, ...rest} = packed; return {...rest, cells};
}
export const sceneKey = ({cityId = null, mx = 0, my = 0} = {}) => (cityId != null ? `city:${cityId}` : `pt:${Math.floor(mx / 2)},${Math.floor(my / 2)}`);

/* ---------- geometria ---------- */
const footprint = (t) => { const s = t.size || 1; return {x0: t.x, y0: t.y, x1: t.x + s, y1: t.y + s}; };
const inFootprint = (t, cx, cy) => { const f = footprint(t); return cx >= f.x0 && cx < f.x1 && cy >= f.y0 && cy < f.y1; };
const centerOf = (t) => ({x: t.x + (t.size || 1) / 2, y: t.y + (t.size || 1) / 2});

/** Primeiro obstáculo ('full' | 'half' | null) no segmento p0→p1 (coordenadas de célula).
 *  Um ponto sobre a aresta entre duas células só conta se AMBAS forem obstáculo (rasar a face de uma parede não bloqueia). */
function rayObstruction(sets, tokens, p0, p1, ignore) {
  const dx = p1.x - p0.x, dy = p1.y - p0.y, len = Math.hypot(dx, dy), steps = Math.max(2, Math.ceil(len * 8)), eps = 0.02;
  let result = null;
  for (let i = 1; i < steps; i += 1) {
    const x = p0.x + dx * i / steps, y = p0.y + dy * i / steps;
    const xs = [...new Set([Math.floor(x - eps), Math.floor(x + eps)])], ys = [...new Set([Math.floor(y - eps), Math.floor(y + eps)])];
    let full = true, half = true;
    for (const cx of xs) for (const cy of ys) {
      const key = `${cx},${cy}`, ignored = ignore.some((t) => inFootprint(t, cx, cy));
      const isFull = !ignored && cx >= 0 && cy >= 0 && sets.sight.has(key);
      const isHalf = isFull || (!ignored && cx >= 0 && cy >= 0 && (sets.half.has(key) || tokens.some((t) => !ignore.includes(t) && !t.dead && inFootprint(t, cx, cy))));
      if (!isFull) full = false; if (!isHalf) half = false;
    }
    if (full) return 'full';
    if (half) result = 'half';
  }
  return result;
}
export function losClear(scene, a, b, ignoreTokens = []) {
  const sets = sceneSets(scene), pa = a.size != null ? centerOf(a) : {x: a.x + .5, y: a.y + .5}, pb = b.size != null ? centerOf(b) : {x: b.x + .5, y: b.y + .5};
  return rayObstruction({...sets, half: new Set()}, [], pa, pb, ignoreTokens) !== 'full';
}

/** Cobertura pelo algoritmo do DMG (cantos do atacante → cantos do alvo). */
export function coverBetween(scene, tokens, attacker, target) {
  const sets = sceneSets(scene), ignore = [attacker, target], others = tokens.filter((t) => !ignore.includes(t));
  const fa = footprint(attacker), ft = footprint(target);
  const ac = [[fa.x0, fa.y0], [fa.x1, fa.y0], [fa.x0, fa.y1], [fa.x1, fa.y1]].map(([x, y]) => ({x, y}));
  const tc = [[ft.x0, ft.y0], [ft.x1, ft.y0], [ft.x0, ft.y1], [ft.x1, ft.y1]].map(([x, y]) => ({x, y}));
  let best = null;
  for (const a of ac) {
    let blocked = 0, full = 0;
    for (const t of tc) { const r = rayObstruction(sets, others, a, t, ignore); if (r) blocked += 1; if (r === 'full') full += 1; }
    if (!best || blocked < best.blocked || (blocked === best.blocked && full < best.full)) best = {blocked, full};
  }
  const centerBlocked = rayObstruction({...sets, half: new Set()}, [], centerOf(attacker), centerOf(target), ignore) === 'full';
  let level = 'none';
  if (centerBlocked && best.full === 4) level = 'total'; else if (best.blocked >= 3) level = 'three'; else if (best.blocked >= 1) level = 'half';
  return {level, acBonus: {none: 0, half: 2, three: 5, total: 99}[level], label: {none: '', half: 'meia cobertura', three: 'três-quartos de cobertura', total: 'cobertura total'}[level], blockedLines: best.blocked};
}

/* ---------- luz e visão ---------- */
const RANK = {dark: 1, dim: 2, bright: 3};
export const lightSources = (scene, tokens) => [...(scene?.lights || []), ...tokens.filter((t) => t.light && !t.dead).map((t) => ({x: t.x + (t.size || 1) / 2 - .5, y: t.y + (t.size || 1) / 2 - .5, ...t.light}))];
export function lightRank(scene, tokens, x, y, sets = null) {
  let rank = RANK[scene?.ambient || 'bright'] || 3; if (rank === 3) return 3;
  sets ||= sceneSets(scene);
  for (const s of lightSources(scene, tokens)) {
    const d = Math.max(Math.abs(s.x - x), Math.abs(s.y - y)) * FT, bright = Number(s.bright || 0), dim = Number(s.dim || 0);
    if (d > bright + dim) continue;
    if (rayObstruction({...sets, half: new Set()}, [], {x: s.x + .5, y: s.y + .5}, {x: x + .5, y: y + .5}, []) === 'full') continue;
    rank = Math.max(rank, d <= bright ? 3 : 2); if (rank === 3) break;
  }
  return rank;
}
export const parseSenses = (text) => {
  const t = String(text || '').toLowerCase(); const g = (re) => Number((re.exec(t) || [0, 0, 0]).slice(1).find(Boolean)) || 0;
  return {darkvision: g(/dark\s?vision\s*(\d+)|visão no escuro\s*(\d+)/), blindsight: g(/blindsight\s*(\d+)|visão às cegas\s*(\d+)/), truesight: g(/truesight\s*(\d+)|visão verdadeira\s*(\d+)/)};
};
export function canSeeCell(scene, tokens, viewer, x, y, sets = null) {
  if ((viewer.conditions || []).includes('blinded')) return false;
  sets ||= sceneSets(scene);
  const c = centerOf(viewer), dist = Math.max(Math.abs(c.x - (x + .5)), Math.abs(c.y - (y + .5))) * FT, senses = viewer.senses || {};
  if (senses.blindsight && dist <= senses.blindsight) return true;
  if (rayObstruction({...sets, half: new Set()}, [], c, {x: x + .5, y: y + .5}, [viewer]) === 'full') return false;
  const rank = lightRank(scene, tokens, x, y, sets);
  return rank >= 2 || (rank === 1 && senses.darkvision >= dist);
}
export function visibleCells(scene, tokens, viewers) {
  const sets = sceneSets(scene), out = new Set();
  for (let y = 0; y < scene.rows; y += 1) for (let x = 0; x < scene.cols; x += 1) {
    for (const v of viewers) if (canSeeCell(scene, tokens, v, x, y, sets)) { out.add(`${x},${y}`); break; }
  }
  return out;
}
export function perceives(scene, tokens, viewer, target) {
  if (!scene || viewer === target) return true;
  if ((target.conditions || []).includes('invisible') && !(viewer.senses?.truesight)) return false;
  const sets = sceneSets(scene), f = footprint(target);
  for (let y = f.y0; y < f.y1; y += 1) for (let x = f.x0; x < f.x1; x += 1) if (canSeeCell(scene, tokens, viewer, x, y, sets)) return true;
  return false;
}
export function visionMods(scene, tokens, attacker, target) {
  const adv = [], dis = []; if (!scene) return {adv, dis};
  if (!perceives(scene, tokens, attacker, target)) dis.push('Alvo não visto');
  if (!perceives(scene, tokens, target, attacker)) adv.push('Atacante não visto');
  return {adv, dis};
}

/* ---------- movimento ---------- */
export function pathCostFt(a, b, {blocked = new Set(), difficult = new Set()} = {}) {
  let x = a.x, y = a.y; const dx = Math.abs(b.x - x), sx = x < b.x ? 1 : -1, dy = -Math.abs(b.y - y), sy = y < b.y ? 1 : -1; let err = dx + dy, total = 0;
  while (x !== b.x || y !== b.y) {
    const e2 = 2 * err; if (e2 >= dy) { err += dy; x += sx; } if (e2 <= dx) { err += dx; y += sy; }
    const key = `${x},${y}`; if (blocked.has(key)) return Infinity; total += difficult.has(key) ? 10 : 5;
  }
  return total;
}
