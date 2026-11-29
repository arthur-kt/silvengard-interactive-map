// Silvengard · encontros por ambiente (orçamento de XP do DMG), saque e distribuição de XP (puro).
const T = [[25, 50, 75, 100], [50, 100, 150, 200], [75, 150, 225, 400], [125, 250, 375, 500], [250, 500, 750, 1100], [300, 600, 900, 1400], [350, 750, 1100, 1700], [450, 900, 1400, 2100], [550, 1100, 1600, 2400], [600, 1200, 1900, 2800],
  [800, 1600, 2400, 3600], [1000, 2000, 3000, 4500], [1100, 2200, 3400, 5100], [1250, 2500, 3800, 5700], [1400, 2800, 4300, 6400], [1600, 3200, 4800, 7200], [2000, 3900, 5900, 8800], [2100, 4200, 6300, 9500], [2400, 4900, 7300, 10900], [2800, 5700, 8500, 12700]];
export const DIFFICULTIES = {easy: {label: 'Fácil', i: 0}, medium: {label: 'Médio', i: 1}, hard: {label: 'Difícil', i: 2}, deadly: {label: 'Mortal', i: 3}};
export const thresholds = (levels) => [0, 1, 2, 3].map((i) => levels.reduce((s, l) => s + T[Math.max(1, Math.min(20, Math.round(l))) - 1][i], 0));
const STEPS = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5];
export function multiplier(count, party) {
  let i = count <= 1 ? 1 : count === 2 ? 2 : count <= 6 ? 3 : count <= 10 ? 4 : count <= 14 ? 5 : 6;
  if (party < 3) i += 1; else if (party >= 6) i -= 1;
  return STEPS[Math.max(0, Math.min(STEPS.length - 1, i))];
}
export const adjustedXp = (groups, party) => { const n = groups.reduce((s, g) => s + g.count, 0), raw = groups.reduce((s, g) => s + g.xp * g.count, 0); return {raw, adjusted: Math.round(raw * multiplier(n, party)), count: n}; };
export function classify(adjusted, levels) { const t = thresholds(levels); return adjusted >= t[3] ? 'deadly' : adjusted >= t[2] ? 'hard' : adjusted >= t[1] ? 'medium' : adjusted >= t[0] ? 'easy' : 'trivial'; }

/** Ambiente do mapa → pool de encontros. */
export function poolFor({biome = 4, h = 30, coastal = false, urban = false, underwater = false} = {}) {
  if (underwater) return 'underwater'; if (urban) return 'urban'; if (h > 52) return 'mountain'; if (h > 38 && ![12].includes(biome)) return 'hill'; if (coastal) return 'coastal';
  return ({1: 'desert', 2: 'desert', 3: 'grassland', 4: 'grassland', 5: 'forest', 6: 'forest', 7: 'forest', 8: 'forest', 9: 'forest', 10: 'arctic', 11: 'arctic', 12: 'swamp'})[biome] || 'grassland';
}
export const POOL_LABEL = {arctic: 'Ártico', coastal: 'Costeiro', desert: 'Deserto', forest: 'Floresta', grassland: 'Planície', hill: 'Colinas', mountain: 'Montanha', swamp: 'Pântano', underdark: 'Subterrâneo', underwater: 'Submerso', urban: 'Urbano'};

/** Sorteia um encontro dentro do orçamento da dificuldade. `pool` = lista [{name,cr,xp}]. */
export function buildEncounter({pool, levels, difficulty = 'medium', rng = Math.random, maxGroups = 3, maxTokens = 14}) {
  const party = Math.max(1, levels.length), budget = thresholds(levels)[DIFFICULTIES[difficulty]?.i ?? 1];
  const usable = pool.filter((m) => m.xp > 0 && m.xp <= budget);
  if (!usable.length) return {groups: [], raw: 0, adjusted: 0, budget, difficulty, party, note: 'Nenhuma criatura deste ambiente cabe no orçamento.'};
  const anchors = usable.filter((m) => m.xp >= budget * 0.12), source = anchors.length ? anchors : usable;
  const anchor = source[Math.floor(rng() * source.length)];
  const groups = [{...anchor, count: 1}];
  const adj = () => adjustedXp(groups, party).adjusted;
  const fillers = usable.filter((m) => m.xp <= anchor.xp);
  let guard = 0;
  while (guard++ < 40) {
    const total = groups.reduce((s, g) => s + g.count, 0); if (total >= maxTokens) break;
    const target = budget * 1.1, cur = adj();
    if (cur >= budget * 0.88) break;
    const pick = rng() < 0.55 || groups.length >= maxGroups ? groups[Math.floor(rng() * groups.length)] : fillers[Math.floor(rng() * fillers.length)];
    const existing = groups.find((g) => g.name === pick.name);
    if (existing) { existing.count += 1; if (adj() > target) { existing.count -= 1; break; } }
    else { groups.push({name: pick.name, cr: pick.cr, xp: pick.xp, count: 1}); if (adj() > target) { groups.pop(); if (groups.length === 1 && groups[0].count > 1) break; } }
  }
  const x = adjustedXp(groups, party);
  return {groups, raw: x.raw, adjusted: x.adjusted, budget, difficulty, party, label: classify(x.adjusted, levels)};
}
/** Chance de encontro na viagem: 1d20 por turno de 4 h; ≥ 18 = encontro. */
export function travelEncounters({hours = 24, rng = Math.random, danger = 0}) {
  const checks = Math.max(1, Math.round(hours / 4)), out = [];
  for (let i = 0; i < checks; i += 1) { const d = 1 + Math.floor(rng() * 20); if (d >= 18 - danger) out.push({watch: i + 1, roll: d}); }
  return out;
}

/* ---------- XP e saque ---------- */
const CR_XP = {0: 10, 0.125: 25, 0.25: 50, 0.5: 100, 1: 200, 2: 450, 3: 700, 4: 1100, 5: 1800, 6: 2300, 7: 2900, 8: 3900, 9: 5000, 10: 5900, 11: 7200, 12: 8400, 13: 10000, 14: 11500, 15: 13000, 16: 15000, 17: 18000, 18: 20000, 19: 22000, 20: 25000, 21: 33000, 22: 41000, 23: 50000, 24: 62000, 30: 155000};
export const crNumber = (cr) => { if (typeof cr === 'number') return cr; const t = String(cr ?? 0); return t.includes('/') ? Number(t.split('/')[0]) / Number(t.split('/')[1]) : Number(t) || 0; };
export const crToXp = (cr) => { const n = crNumber(cr); const keys = Object.keys(CR_XP).map(Number).sort((a, b) => a - b); const k = keys.reduce((best, x) => (x <= n ? x : best), keys[0]); return CR_XP[k]; };
export const xpShare = (total, count) => (count > 0 ? Math.floor(total / count) : 0);
const d = (rng, n, s) => { let t = 0; for (let i = 0; i < n; i += 1) t += 1 + Math.floor(rng() * s); return t; };
const TABLES = [
  [4, [[30, (r) => ({cp: d(r, 5, 6)})], [60, (r) => ({sp: d(r, 4, 6)})], [70, (r) => ({ep: d(r, 3, 6)})], [95, (r) => ({gp: d(r, 3, 6)})], [100, (r) => ({pp: d(r, 1, 6)})]]],
  [10, [[30, (r) => ({cp: d(r, 4, 6) * 100, ep: d(r, 1, 6) * 10})], [60, (r) => ({sp: d(r, 6, 6) * 10, gp: d(r, 2, 6) * 10})], [70, (r) => ({ep: d(r, 3, 6) * 10, gp: d(r, 2, 6) * 10})], [95, (r) => ({gp: d(r, 4, 6) * 10})], [100, (r) => ({gp: d(r, 2, 6) * 10, pp: d(r, 3, 6)})]]],
  [16, [[20, (r) => ({sp: d(r, 4, 6) * 100, gp: d(r, 1, 6) * 100})], [35, (r) => ({ep: d(r, 1, 6) * 100, gp: d(r, 1, 6) * 100})], [75, (r) => ({gp: d(r, 2, 6) * 100, pp: d(r, 1, 6) * 10})], [100, (r) => ({gp: d(r, 2, 6) * 100, pp: d(r, 2, 6) * 10})]]],
  [99, [[15, (r) => ({ep: d(r, 2, 6) * 1000, gp: d(r, 8, 6) * 100})], [55, (r) => ({gp: d(r, 1, 6) * 1000, pp: d(r, 1, 6) * 100})], [100, (r) => ({gp: d(r, 1, 6) * 1000, pp: d(r, 2, 6) * 100})]]],
];
export function individualTreasure(cr, rng = Math.random) {
  const row = TABLES.find(([max]) => cr <= max)[1], roll = 1 + Math.floor(rng() * 100);
  return row.find(([upto]) => roll <= upto)[1](rng);
}
export const addCoins = (a, b) => { const out = {...a}; for (const [k, v] of Object.entries(b)) out[k] = (out[k] || 0) + v; return out; };
const RARITY_BY_CR = [[4, [['Common', 70], ['Uncommon', 30]], 0.1], [10, [['Uncommon', 60], ['Rare', 40]], 0.25], [16, [['Rare', 60], ['Very Rare', 40]], 0.35], [99, [['Very Rare', 60], ['Legendary', 40]], 0.5]];
export function rollLoot({monsters, rng = Math.random, items = []}) {
  let coins = {}; const found = [];
  for (const m of monsters) {
    coins = addCoins(coins, individualTreasure(Number(m.cr) || 0, rng));
    const [, table, chance] = RARITY_BY_CR.find(([max]) => (Number(m.cr) || 0) <= max);
    if ((Number(m.cr) || 0) >= 1 && rng() < chance) {
      let roll = rng() * 100, rarity = table[0][0]; for (const [r, w] of table) { if (roll < w) { rarity = r; break; } roll -= w; }
      const pool = items.filter((i) => i.magic && !i.cursed && String(i.rarity).toLowerCase() === rarity.toLowerCase());
      if (pool.length) { const it = pool[Math.floor(rng() * pool.length)]; found.push({id: it.id, name: it.name, rarity: it.rarity, from: m.name, description: it.description}); }
    }
  }
  return {coins, items: found};
}
export const coinsText = (c) => ['pp', 'gp', 'ep', 'sp', 'cp'].filter((k) => c[k]).map((k) => `${c[k]} ${k.toUpperCase()}`).join(' · ') || 'sem moedas';
