// Silvengard · campo de batalha gerado a partir do mapa (bioma, água, vegetação e, se houver, a vila da Visão Local).
import * as SC from './scene-core.js?v=7';
import * as EN from './encounter-core.js?v=7';
import {M_PER_UNIT as M} from './local-field.js?v=56';

const TREE_P = {3: .012, 4: .016, 5: .07, 6: .13, 7: .17, 8: .15, 9: .15, 10: .01, 12: .05};
const AMBIENT = {manha: 'bright', dia: 'bright', tarde: 'dim', noite: 'dark'};
const hash = (x, y, s = 0) => { let h = Math.imul((x | 0) + s * 131, 374761393) + Math.imul((y | 0) + s * 57, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vn = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); const a = hash(ix, iy, 7), b = hash(ix + 1, iy, 7), c = hash(ix, iy + 1, 7), d = hash(ix + 1, iy + 1, 7); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x, y) => .6 * vn(x, y) + .3 * vn(x * 2.1 + 5, y * 2.1 - 3) + .1 * vn(x * 4.3, y * 4.3 + 9);

export function createLocalBattle(ctx) {
  const {surface, cellAt, cellColor, getStreet} = ctx;
  const U = (5 * 0.3048) / M; // unidades do mapa por casa de 5 pés

  /** Constrói a cena em volta de (mx,my). `info` (opcional) traz a vila da Visão Local. */
  function build({mx, my, cityId = null, info = null, time = 'dia', name = ''}) {
    const scene = SC.emptyScene({key: SC.sceneKey({cityId, mx, my}), name});
    const colors = [];
    const lay = info?.lay || null, cx = info?.cx ?? mx, cy = info?.cy ?? my;
    const wallR = lay ? (lay.wallR || (lay.walled ? lay.Rt * 1.08 + 8 : 0)) : 0;
    const home = cellAt(mx, my), biome = home?.biome ?? 4;
    let water = 0;
    for (let j = 0; j < scene.rows; j += 1) for (let i = 0; i < scene.cols; i += 1) {
      const wx = mx + (i - scene.cols / 2 + .5) * U, wy = my + (j - scene.rows / 2 + .5) * U, cell = cellAt(wx, wy);
      const h = surface(wx, wy), land = !!cell && cell.h >= 20 && h > .02;
      let kind = 'open';
      colors.push(cell ? '#' + cellColor(cell).getHexString() : '#2b6f86');
      if (!land) { kind = 'water'; water += 1; }
      else if (h < .4) kind = 'shallow';
      else {
        const b = cell.biome, n = fbm(wx * .35, wy * .35), slope = Math.abs(surface(wx + U, wy) - surface(wx - U, wy)) + Math.abs(surface(wx, wy + U) - surface(wx, wy - U));
        if (slope > 14 && cell.h > 46) kind = 'rock'; else if (slope > 6) kind = 'hill';
        else if (([1, 2, 10, 11].includes(b) || cell.h > 46) && hash(i, j, 3) < (cell.h > 52 ? .1 : .05)) kind = 'rock';
        else if (hash(i, j, 5) < (TREE_P[b] || 0) * (.4 + 1.2 * n) * 1.4) kind = 'tree';
        else if (([5, 6, 7, 8, 9].includes(b) && n > .64) || (b === 12 && n > .5)) kind = 'brush';
      }
      if (lay && land) {
        const lu = wx - cx, lv = wy - cy, r = Math.hypot(lu, lv);
        let inRoad = false;
        for (const rd of lay.roads || []) { const p = rd.pts; for (let k = 0; k < p.length - 1 && !inRoad; k += 1) { const ax = p[k][0], ay = p[k][1], bx = p[k + 1][0], by = p[k + 1][1], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((lu - ax) * dx + (lv - ay) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(lu - ax - dx * t, lv - ay - dy * t) <= (rd.w || 1) + .2) inRoad = true; } if (inRoad) break; }
        if (lay.plaza && r <= lay.plaza) kind = 'plaza'; else if (inRoad && kind !== 'water') kind = 'road';
        for (const b of lay.placed || []) { const dx = lu - b.x, dz = lv - b.z, c = Math.cos(b.r), s = Math.sin(b.r), xl = dx * c - dz * s, zl = dx * s + dz * c; if (Math.abs(xl) <= b.hw && Math.abs(zl) <= b.hd) { kind = 'wall'; break; } }
        if (wallR && Math.abs(r - wallR) <= .42) { const ang = Math.atan2(lv, lu); const gate = (lay.roads || []).some((rd) => rd.main && !rd.ring && Math.abs(Math.atan2(Math.sin(ang - rd.a), Math.cos(ang - rd.a))) < .08); if (!gate) kind = 'wall'; }
        if (lay.fort) { const m = Math.max(Math.abs(lu), Math.abs(lv)); if (Math.abs(m - 10) <= .42 && !(lv > 0 && Math.abs(lu) < 1.6)) kind = 'wall'; else if (m < 9.6) kind = kind === 'wall' ? kind : 'floor'; }
      }
      scene.cells[j * scene.cols + i] = kind;
    }
    const coastal = water > scene.cells.length * .04;
    scene.colors = colors;
    scene.ambient = AMBIENT[time] || 'bright';
    scene.fog = 'off';
    scene.meta = {biome, pool: EN.poolFor({biome, h: home?.h ?? 30, coastal, urban: !!lay && !lay.village && !lay.fort}), climate: info?.climate || null, cityId, cityName: info?.cityName || '', origin: {mx, my}, time, fromStreet: !!info};
    if (!name) scene.name = info?.cityName ? `${info.cityName} · campo de batalha` : `Campo · ${EN.POOL_LABEL[scene.meta.pool] || 'terreno'}`;
    scene.lights = (info?.lamps || []).map(([lx, ly]) => ({x: Math.round((lx - mx) / U + scene.cols / 2 - .5), y: Math.round((ly - my) / U + scene.rows / 2 - .5), bright: 20, dim: 20})).filter((l) => l.x >= 0 && l.y >= 0 && l.x < scene.cols && l.y < scene.rows);
    return scene;
  }

  /** Lê a vila atual da Visão Local (precisa de street.scene()). */
  function streetInfo() {
    const st = getStreet?.(); const s = st?.scene?.(); if (!s?.active) return null;
    const time = document.querySelector('#streetHud [data-time].active')?.dataset.time || 'dia';
    return {mx: s.x, my: s.y, cityId: s.city?.i ?? null, info: {lay: s.lay, cx: s.cx, cy: s.cy, climate: s.climate, cityName: s.city ? ctx.title?.(s.city) : '', lamps: s.lamps || []}, time};
  }
  const fromStreet = () => { const i = streetInfo(); return i ? build(i) : null; };

  /** A partir do mapa: entra na Visão Local para obter a vila exata, captura e sai. */
  async function fromMap(mx, my, cityId = null) {
    const st = getStreet?.(); let info = null;
    if (st && !st.active) {
      try { await st.enterAt(mx, my, cityId != null ? {cityId} : {}); const s = st.scene?.(); if (s?.active) info = {lay: s.lay, cx: s.cx, cy: s.cy, climate: s.climate, cityName: s.city ? ctx.title?.(s.city) : '', lamps: s.lamps || []}; if (st.active) st.exit(); } catch { try { st.exit?.(true); } catch { /* sem vila */ } }
    }
    const city = cityId != null ? ctx.D.cities.find((c) => c.i === cityId) : null;
    return build({mx: city ? city.x : mx, my: city ? city.y : my, cityId, info, name: ''});
  }
  return {build, fromStreet, fromMap, streetInfo, unit: U};
}
