import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dist = path.join(root, 'app', 'dist');
const load = (f) => import(pathToFileURL(path.join(dist, f)).href);
const SC = await load('scene-core.js');
const EN = await load('encounter-core.js');
const DU = await load('duration-core.js');
const read = (f) => JSON.parse(fs.readFileSync(path.join(dist, '5e', f), 'utf8'));
const seeded = (s = 11) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const tok = (id, x, y, over = {}) => ({id, x, y, size: 1, conditions: [], ...over});
const wallAt = (cells) => { const w = SC.emptyScene(); for (const [x, y] of cells) w.cells[y * w.cols + x] = 'wall'; return w; };

test('cena: compacta, restaura e usa chave estável por local', () => {
  const s = SC.emptyScene({name: 'Teste'}); s.cells[5] = 'wall'; s.cells[6] = 'wall'; s.cells[7] = 'tree';
  assert.deepEqual(SC.unpackScene(JSON.parse(JSON.stringify(SC.packScene(s)))).cells, s.cells);
  assert.equal(SC.sceneKey({cityId: 12}), 'city:12');
  assert.equal(SC.sceneKey({mx: 100.4, my: 50.2}), SC.sceneKey({mx: 101.5, my: 51.1}));
  const sets = SC.sceneSets(s); assert.ok(sets.blocked.has('5,0') && sets.difficult.has('7,0') && sets.half.has('7,0'));
});

test('linha de visão e cobertura (DMG): parede, árvore, criatura, canto', () => {
  const a = tok('a', 2, 5), b = tok('b', 8, 5);
  assert.equal(SC.losClear(SC.emptyScene(), a, b), true); assert.equal(SC.coverBetween(SC.emptyScene(), [a, b], a, b).level, 'none');
  assert.equal(SC.coverBetween(wallAt([[5, 3], [5, 4], [5, 5], [5, 6], [5, 7]]), [a, b], a, b).level, 'total');
  const s = SC.emptyScene(); s.cells[5 * 30 + 5] = 'tree'; const half = SC.coverBetween(s, [a, b], a, b); assert.equal(half.level, 'half'); assert.equal(half.acBonus, 2);
  assert.equal(SC.coverBetween(SC.emptyScene(), [a, b, tok('m', 5, 5)], a, b).level, 'half');
  assert.equal(SC.coverBetween(wallAt([[4, 5]]), [a, b], a, b).level, 'half');
  assert.equal(SC.coverBetween(wallAt([[5, 4], [5, 5], [5, 6]]), [a, b], a, b).level, 'total');
  const d1 = tok('d1', 2, 2), d2 = tok('d2', 8, 8); assert.equal(SC.coverBetween(wallAt([[5, 5]]), [d1, d2], d1, d2).level, 'three');
  assert.equal(SC.coverBetween(wallAt([[8, 4]]), [a, b], a, b).level, 'none');
});

test('luz e visão: escuridão exige visão no escuro, tocha ilumina, não visto dá desvantagem', () => {
  const s = SC.emptyScene({ambient: 'dark'}); const pc = tok('pc', 3, 3, {senses: {darkvision: 0}}), elf = tok('elf', 3, 4, {senses: {darkvision: 60}}), orc = tok('orc', 8, 3);
  assert.equal(SC.perceives(s, [pc, orc], pc, orc), false); assert.equal(SC.perceives(s, [elf, orc], elf, orc), true);
  pc.light = {bright: 20, dim: 20}; assert.equal(SC.perceives(s, [pc, orc], pc, orc), true);
  assert.ok(SC.visionMods(s, [tok('x', 3, 3), orc], tok('x', 3, 3), orc).dis.includes('Alvo não visto'));
  assert.equal(SC.parseSenses('darkvision 120 ft., passive Perception 12').darkvision, 120);
  assert.equal(SC.parseSenses('Visão no escuro 60 ft.').darkvision, 60);
  assert.equal(SC.visibleCells({...s, ambient: 'bright'}, [], [tok('v', 0, 0)]).size, 600);
});

test('movimento: parede impede, terreno difícil custa o dobro', () => {
  const sets = {blocked: new Set(['3,0']), difficult: new Set(['1,0'])};
  assert.equal(SC.pathCostFt({x: 0, y: 0}, {x: 2, y: 0}, sets), 15); assert.equal(SC.pathCostFt({x: 0, y: 0}, {x: 5, y: 0}, sets), Infinity);
});

test('encontros: limiares, multiplicador e orçamento respeitado em todos os ambientes reais', () => {
  assert.deepEqual(EN.thresholds([3, 3, 3, 3]), [300, 600, 900, 1600]);
  assert.equal(EN.multiplier(1, 4), 1); assert.equal(EN.multiplier(3, 4), 2); assert.equal(EN.multiplier(3, 2), 2.5); assert.equal(EN.multiplier(8, 6), 2);
  const rng = seeded();
  for (const p of read('encounters.json')) for (const diff of ['easy', 'medium', 'hard', 'deadly']) for (const lv of [1, 5, 11]) {
    const e = EN.buildEncounter({pool: p.combatants, levels: [lv, lv, lv, lv], difficulty: diff, rng});
    if (!e.groups.length) continue;
    assert.ok(e.adjusted <= e.budget * 1.15, `${p.id} ${diff} nv${lv}: ${e.adjusted} > ${e.budget}`); assert.ok(e.groups.reduce((n, g) => n + g.count, 0) <= 14);
  }
  assert.equal(EN.poolFor({biome: 9, h: 30}), 'forest'); assert.equal(EN.poolFor({biome: 4, h: 60}), 'mountain'); assert.equal(EN.poolFor({biome: 12}), 'swamp'); assert.equal(EN.poolFor({biome: 4, coastal: true}), 'coastal');
  const hits = Array.from({length: 4000}, () => EN.travelEncounters({hours: 4, rng}).length).reduce((a, b) => a + b, 0) / 4000; assert.ok(Math.abs(hits - 0.15) < 0.03, `chance ${hits}`);
});

test('saque, XP e conversão ND→XP', () => {
  const items = read('items.json'), rng = seeded(5);
  const small = EN.rollLoot({monsters: Array(300).fill({name: 'Goblin', cr: 0.25}), rng, items}), big = EN.rollLoot({monsters: Array(300).fill({name: 'Dragão', cr: 17}), rng, items});
  assert.ok((big.coins.gp || 0) + (big.coins.pp || 0) > (small.coins.gp || 0) * 20);
  assert.ok(big.items.length > 60 && big.items.some((i) => /very rare|legendary/i.test(i.rarity)));
  assert.equal(EN.xpShare(1000, 3), 333); assert.equal(EN.coinsText({gp: 12, cp: 5}), '12 GP · 5 CP');
  assert.deepEqual([EN.crToXp('1/4'), EN.crToXp(5), EN.crToXp(0.5), EN.crToXp(17)], [50, 1800, 100, 18000]);
});

test('durações: rodadas, concentração e salvaguarda ao fim do turno', () => {
  assert.equal(DU.parseDurationRounds('Concentration, up to 1 minute'), 10); assert.equal(DU.parseDurationRounds('1 hour'), 600); assert.equal(DU.parseDurationRounds('Instantaneous'), 0); assert.equal(DU.parseDurationRounds('Until dispelled'), null);
  const caster = tok('c', 0, 0), target = tok('t', 1, 0);
  DU.startTimer(target, {kind: 'effect', key: 'bless', label: 'Bênção', rounds: 2, source: 'c'});
  DU.startTimer(target, {kind: 'condition', key: 'paralyzed', label: 'Paralisado', rounds: null, source: 'c', saveEnd: {ability: 'wis', dc: 15}});
  assert.deepEqual([target.effects, target.conditions], [['bless'], ['paralyzed']]);
  assert.equal(DU.tickStartOfTurn([caster, target], caster).length, 0); assert.equal(target.timers[0].rounds, 1);
  assert.equal(DU.tickStartOfTurn([caster, target], caster).length, 1); assert.deepEqual(target.effects, []);
  DU.endTimer(target, DU.pendingEndSaves(target)[0]); assert.deepEqual(target.conditions, []);
  assert.equal(DU.hasSaveEnd('At the end of each of its turns, the target can make another Wisdom saving throw. On a success, the spell ends on the target.'), true);
  assert.equal(DU.hasSaveEnd('The target is frightened of you until the end of your next turn.'), false);
});
