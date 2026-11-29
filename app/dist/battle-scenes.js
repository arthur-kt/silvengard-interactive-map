// Silvengard · cena do tabuleiro: terreno gerado, luz, névoa de guerra, cenas por local, encontros, recompensas e descansos.
import * as SC from './scene-core.js?v=7';
import * as EN from './encounter-core.js?v=7';

const KEY = 'silvengard-battle-scenes-v1';
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const num = (v, f = 0) => (Number.isFinite(Number(v)) ? Number(v) : f);
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const shade = (hex, f) => { const n = parseInt(String(hex || '#5c6b48').slice(1), 16); const c = (v) => Math.max(0, Math.min(255, Math.round(v * f))); return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`; };
const LIGHTS = {none: null, torch: {bright: 20, dim: 20, label: 'Tocha'}, lantern: {bright: 30, dim: 30, label: 'Lanterna'}, spell: {bright: 20, dim: 20, label: 'Luz (magia)'}, candle: {bright: 5, dim: 5, label: 'Vela'}};
const AMB = {bright: 'Dia / iluminado', dim: 'Penumbra', dark: 'Escuridão'};

export function createScenes(api) {
  const {panel, getTokens, getSelected, addMonster, removeToken, characters, getMonsters, toast, save, refresh, redraw, getSnapshot, applySnapshot, syncSheets, endCombatState} = api;
  const st = {scene: null, sets: null, vis: null, ranks: null, cacheKey: '', bg: null, pools: null, items: null, enc: null, summary: null, explored: new Set(), open: {scene: true, enc: false, end: false}};
  const box = () => panel.querySelector('#bbScenes');
  const store = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{"list":{}}'); } catch { return {list: {}}; } };
  const putStore = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { toast('Armazenamento cheio: não foi possível guardar a cena.', true); } };
  const sheetOf = (t) => characters.getSheets().find((s) => String(s.id) === String(t.sheetId));
  const pcs = () => getTokens().filter((t) => t.kind === 'character' && !t.dead);

  /* ---------- cena ---------- */
  function setScene(scene, snap = null) {
    st.scene = scene ? SC.unpackScene(scene) : null; st.sets = null; st.cacheKey = ''; st.bg = null; st.vis = null;
    st.explored = new Set(st.scene?.explored || []);
    if (snap) applySnapshot(snap);
    refresh(); render();
  }
  const getScene = () => st.scene;
  const sets = () => { if (!st.scene) return {blocked: new Set(), difficult: new Set(), half: new Set(), sight: new Set()}; return st.sets ||= SC.sceneSets(st.scene); };
  const blocked = (x, y, size = 1) => { if (!st.scene) return false; const b = sets().blocked; for (let j = 0; j < size; j += 1) for (let i = 0; i < size; i += 1) if (b.has(`${x + i},${y + j}`)) return true; return false; };

  /* ---------- desenho ---------- */
  function paintKind(g, kind, x, y, c, i, j) {
    const r = hash(i, j);
    if (kind === 'wall') { g.fillStyle = '#34322f'; g.fillRect(x, y, c, c); g.strokeStyle = '#1d1c1a'; g.lineWidth = 1; for (let k = 1; k < 4; k += 1) { g.beginPath(); g.moveTo(x, y + k * c / 4); g.lineTo(x + c, y + k * c / 4); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x, y, c, 3); }
    else if (kind === 'road') { g.fillStyle = 'rgba(150,125,85,.78)'; g.fillRect(x, y, c, c); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x + r * c * .6, y + r * c * .5, c * .12, c * .12); }
    else if (kind === 'plaza' || kind === 'floor') { g.fillStyle = kind === 'plaza' ? 'rgba(176,164,140,.85)' : 'rgba(110,100,88,.9)'; g.fillRect(x, y, c, c); g.strokeStyle = 'rgba(0,0,0,.14)'; g.strokeRect(x + .5, y + .5, c - 1, c - 1); }
    else if (kind === 'water' || kind === 'shallow') { g.fillStyle = kind === 'water' ? 'rgba(33,90,115,.92)' : 'rgba(80,150,170,.75)'; g.fillRect(x, y, c, c); g.strokeStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(x + c * .15, y + c * (.35 + r * .3)); g.quadraticCurveTo(x + c * .5, y + c * (.2 + r * .3), x + c * .85, y + c * (.35 + r * .3)); g.stroke(); }
    else if (kind === 'tree') { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(x + c * .54, y + c * .56, c * .4, 0, 7); g.fill(); g.fillStyle = shade('#2f6b3a', .85 + r * .3); g.beginPath(); g.arc(x + c * .5, y + c * .5, c * .4, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.arc(x + c * .4, y + c * .38, c * .16, 0, 7); g.fill(); }
    else if (kind === 'brush') { g.fillStyle = 'rgba(40,85,40,.55)'; g.fillRect(x, y, c, c); g.strokeStyle = 'rgba(160,210,120,.4)'; for (let k = 0; k < 4; k += 1) { const bx = x + c * (.15 + hash(i + k, j) * .7), by = y + c * (.3 + hash(i, j + k) * .6); g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - 2, by - c * .22); g.moveTo(bx, by); g.lineTo(bx + 2, by - c * .2); g.stroke(); } }
    else if (kind === 'rock') { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x + c * .52, y + c * .62, c * .38, c * .24, 0, 0, 7); g.fill(); g.fillStyle = shade('#8c8a82', .8 + r * .3); g.beginPath(); g.moveTo(x + c * .15, y + c * .7); g.lineTo(x + c * .3, y + c * .25); g.lineTo(x + c * .7, y + c * .2); g.lineTo(x + c * .88, y + c * .65); g.closePath(); g.fill(); }
    else if (kind === 'hill') { g.strokeStyle = 'rgba(70,50,20,.5)'; for (let k = 0; k < 3; k += 1) { g.beginPath(); g.moveTo(x, y + c * (.25 + k * .3)); g.lineTo(x + c, y + c * (.1 + k * .3)); g.stroke(); } }
    else if (kind === 'fence') { g.strokeStyle = '#6a5237'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + c / 2); g.lineTo(x + c, y + c / 2); g.stroke(); }
  }
  function background(cell) {
    const s = st.scene, key = `${s.id}:${cell}`; if (st.bg?.key === key) return st.bg.canvas;
    const cv = document.createElement('canvas'); cv.width = s.cols * cell; cv.height = s.rows * cell; const g = cv.getContext('2d');
    for (let j = 0; j < s.rows; j += 1) for (let i = 0; i < s.cols; i += 1) {
      const idx = j * s.cols + i, kind = s.cells[idx], x = i * cell, y = j * cell;
      g.fillStyle = shade(s.colors?.[idx], .72 + hash(i, j) * .14); g.fillRect(x, y, cell, cell);
      paintKind(g, kind, x, y, cell, i, j);
    }
    st.bg = {key, canvas: cv}; return cv;
  }
  function visibility() {
    const s = st.scene; if (!s) return null; const tokens = getTokens(), viewers = pcs().filter((t) => t.hp > 0);
    const key = [s.id, s.ambient, s.fog, JSON.stringify(s.lights), viewers.map((v) => `${v.x},${v.y},${v.size},${JSON.stringify(v.light || '')},${v.senses?.darkvision || 0},${(v.conditions || []).includes('blinded')}`).join('|'), tokens.filter((t) => t.light).map((t) => `${t.x},${t.y},${JSON.stringify(t.light)}`).join('|')].join('#');
    if (key === st.cacheKey) return st;
    st.cacheKey = key; const ss = sets();
    st.vis = s.fog && s.fog !== 'off' ? SC.visibleCells(s, tokens, viewers) : null;
    st.ranks = null;
    if (s.ambient !== 'bright') { st.ranks = []; for (let j = 0; j < s.rows; j += 1) for (let i = 0; i < s.cols; i += 1) st.ranks.push(SC.lightRank(s, tokens, i, j, ss)); }
    if (st.vis) for (const k of st.vis) st.explored.add(k);
    return st;
  }
  function drawBackground(ctx, {cell}) { if (st.scene) ctx.drawImage(background(cell), 0, 0); }
  function drawFog(ctx, {cell}) {
    const s = st.scene; if (!s) return; const v = visibility(); if (!v) return;
    for (let j = 0; j < s.rows; j += 1) for (let i = 0; i < s.cols; i += 1) {
      let a = 0;
      if (v.ranks) { const r = v.ranks[j * s.cols + i]; a = r === 1 ? .5 : r === 2 ? .22 : 0; }
      if (v.vis && !v.vis.has(`${i},${j}`)) { const seen = st.explored.has(`${i},${j}`); a = Math.max(a, seen ? .58 : (s.fog === 'players' ? .97 : .62)); }
      if (a > 0) { ctx.fillStyle = s.ambient === 'dark' ? `rgba(6,10,24,${a})` : `rgba(8,12,22,${a})`; ctx.fillRect(i * cell, j * cell, cell, cell); }
    }
    for (const l of SC.lightSources(s, getTokens())) { const x = (l.x + .5) * cell, y = (l.y + .5) * cell, g = ctx.createRadialGradient(x, y, 2, x, y, ((l.bright + l.dim) / 5) * cell); g.addColorStop(0, 'rgba(255,200,110,.22)'); g.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, ((l.bright + l.dim) / 5) * cell, 0, 7); ctx.fill(); }
  }
  function hidden(token) {
    const s = st.scene; if (!s || s.fog !== 'players' || token.kind !== 'monster') return false; const v = visibility(); if (!v?.vis) return false;
    for (let j = 0; j < token.size; j += 1) for (let i = 0; i < token.size; i += 1) if (v.vis.has(`${token.x + i},${token.y + j}`)) return false;
    return true;
  }

  /* ---------- cenas guardadas ---------- */
  function snapshotNow() { const snap = getSnapshot(); if (st.scene) st.scene.explored = [...st.explored]; return snap; }
  function saveCurrent() {
    if (!st.scene) return toast('Não há cena para guardar: gere uma pelo mapa (⚔ Lutar aqui).', true);
    const s = store(), key = st.scene.key || `scene:${Date.now()}`; st.scene.key = key;
    s.list[key] = {key, name: st.scene.name, updatedAt: Date.now(), scene: SC.packScene({...st.scene, explored: [...st.explored]}), snap: snapshotNow()};
    putStore(s); toast(`Cena guardada: ${st.scene.name}.`); render();
  }
  const listSaved = () => Object.values(store().list).sort((a, b) => b.updatedAt - a.updatedAt);
  const getSaved = (key) => store().list[key] || null;
  function openSaved(key) { const e = getSaved(key); if (!e) return false; setScene(e.scene, e.snap); toast(`Cena aberta: ${e.name}.`); return true; }
  function removeSaved(key) { const s = store(); delete s.list[key]; putStore(s); render(); }
  const autosave = () => { if (!st.scene?.key || !getSaved(st.scene.key)) return; const s = store(); const e = s.list[st.scene.key]; e.snap = snapshotNow(); e.scene = SC.packScene({...st.scene, explored: [...st.explored]}); e.updatedAt = Date.now(); putStore(s); };

  /* ---------- encontros ---------- */
  async function loadPools() { if (!st.pools) { try { st.pools = await (await fetch('./5e/encounters.json')).json(); } catch { st.pools = []; } } return st.pools; }
  async function loadItems() { if (!st.items) { try { st.items = await (await fetch('./5e/items.json')).json(); } catch { st.items = []; } } return st.items; }
  const partyLevels = () => { const l = pcs().map((t) => num(sheetOf(t)?.level, 1)); return l.length ? l : [3, 3, 3, 3]; };
  async function rollEncounter({pool = null, difficulty = 'medium'} = {}) {
    const pools = await loadPools(), id = pool || st.scene?.meta?.pool || 'grassland', p = pools.find((x) => x.id === id) || pools[0];
    const e = EN.buildEncounter({pool: (p?.combatants || []).map((c) => ({name: c.name, cr: c.cr, xp: c.xp})), levels: partyLevels(), difficulty});
    st.enc = {...e, pool: id, poolLabel: EN.POOL_LABEL[id] || id}; renderEnc(); return st.enc;
  }
  function placeEnemy(token) {
    const cols = SC.COLS, rows = SC.ROWS, tokens = getTokens();
    const free = (x, y) => x >= 0 && y >= 0 && x + token.size <= cols && y + token.size <= rows && !blocked(x, y, token.size) && !tokens.some((o) => o !== token && x < o.x + o.size && x + token.size > o.x && y < o.y + o.size && y + token.size > o.y);
    for (let tries = 0; tries < 300; tries += 1) { const x = cols - 10 + Math.floor(Math.random() * 9), y = Math.floor(Math.random() * (rows - token.size + 1)); if (free(x, y)) { token.x = x; token.y = y; return; } }
    for (let y = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1) if (free(x, y)) { token.x = x; token.y = y; return; }
  }
  function addEncounterToBoard() {
    const e = st.enc; if (!e?.groups?.length) return toast('Sorteie um encontro primeiro.', true);
    let added = 0;
    for (const g of e.groups) { const m = getMonsters().find((x) => x.name.toLowerCase() === g.name.toLowerCase()); if (!m) { toast(`${g.name} não existe no compêndio.`, true); continue; } for (let i = 0; i < g.count; i += 1) { const t = addMonster(m); if (t) { placeEnemy(t); added += 1; } } }
    refresh(); save(); toast(`${added} criatura(s) adicionada(s) ao tabuleiro.`);
  }

  /* ---------- fim de combate, recompensas, descansos ---------- */
  async function endCombat() {
    const items = await loadItems(), tokens = getTokens(), dead = tokens.filter((t) => t.kind === 'monster' && (t.defeated || t.hp <= 0)), party = pcs();
    const info = dead.map((t) => { const m = getMonsters().find((x) => String(x.id) === String(t.monsterId)); const cr = EN.crNumber(m?.cr); return {id: t.id, name: t.name, cr, xp: num(m?.xp, 0) || EN.crToXp(cr)}; });
    const total = info.reduce((n, m) => n + m.xp, 0), loot = EN.rollLoot({monsters: info, items});
    st.open.end = true; st.summary = {dead: info, total, share: EN.xpShare(total, party.length), party: party.map((t) => t.id), loot, applied: false}; render();
  }
  function applyRewards() {
    const sm = st.summary; if (!sm || sm.applied) return; const party = sm.party.map((id) => getTokens().find((t) => t.id === id)).filter(Boolean); if (!party.length) return toast('Nenhum personagem para receber.', true);
    party.forEach((t, i) => {
      characters.addXp?.(t.sheetId, sm.share);
      const part = {}; for (const [k, v] of Object.entries(sm.loot.coins)) part[k] = Math.floor(v / party.length) + (i === 0 ? v % party.length : 0);
      characters.addCoins?.(t.sheetId, part);
      sm.loot.items.filter((_, n) => n % party.length === i).forEach((it) => characters.addItem?.(t.sheetId, {id: `loot:${it.id}:${Date.now()}${i}`, name: it.name, amount: 1, description: it.description || ''}));
    });
    sm.applied = true; syncSheets(); refresh(); toast(`XP e saque entregues a ${party.length} personagem(ns).`); renderEnd();
  }
  function cleanDefeated() { for (const t of getTokens().filter((x) => x.kind === 'monster' && (x.defeated || x.hp <= 0))) removeToken(t.id); endCombatState(); refresh(); st.summary = null; renderEnd(); }
  function shortRestAll(dice) { const out = []; for (const t of pcs()) { const r = characters.shortRestSheet?.(t.sheetId, dice); if (r) out.push(`${t.name}: +${r.heal} PV (${r.spent} dado(s))`); } syncSheets(); refresh(); toast(out.join(' · ') || 'Nada a recuperar.'); }
  function longRestAll() { for (const t of pcs()) { characters.longRestSheet?.(t.sheetId); t.conditions = []; t.effects = []; t.timers = []; t.concentration = null; t.deathSaves = null; t.defeated = false; t.used = {action: false, bonus: false, reaction: false}; } syncSheets(); refresh(); save(); toast('Descanso longo concluído para o grupo.'); }

  /* ---------- painel ---------- */
  const sel = (id, opts, cur) => `<select id="${id}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  function render() {
    const b = box(); if (!b) return; const s = st.scene, token = getSelected();
    b.innerHTML = `<details data-sec="scene" ${st.open.scene ? 'open' : ''}><summary>Cena e luz</summary>
      <div class="bbSceneHead">${s ? `<b>${esc(s.name)}</b><small>${esc(EN.POOL_LABEL[s.meta?.pool] || '')} · ${esc(AMB[s.ambient])}${s.meta?.cityName ? ' · ' + esc(s.meta.cityName) : ''}</small>` : '<small>Sem cena: grade livre. Gere uma pelo mapa: <b>⚔ Lutar aqui</b> (Visão Local) ou <b>⚔ Tabuleiro deste local</b> (ficha da cidade).</small>'}</div>
      <div class="bbSceneRow"><button data-sc="save">Guardar cena</button><button data-sc="clear" ${s ? '' : 'disabled'}>Limpar cena</button></div>
      <label>Luz${sel('scAmbient', [['bright', 'Dia / iluminado'], ['dim', 'Penumbra'], ['dark', 'Escuridão']], s?.ambient || 'bright')}</label>
      <label>Névoa de guerra${sel('scFog', [['off', 'Desligada'], ['gm', 'Mestre (vê tudo, esmaecido)'], ['players', 'Jogadores (oculta)']], s?.fog || 'off')}</label>
      <label>Fonte de luz (selecionado)${sel('scLight', [['none', 'Nenhuma'], ['torch', 'Tocha 20/40'], ['lantern', 'Lanterna 30/60'], ['spell', 'Magia Luz 20/40'], ['candle', 'Vela 5/10']], Object.entries(LIGHTS).find(([, v]) => v && token?.light && v.bright === token.light.bright)?.[0] || 'none')}</label>
      <div class="bbSceneSaved">${listSaved().map((e) => `<div class="bbSceneItem"><span><b>${esc(e.name)}</b><small>${new Date(e.updatedAt).toLocaleDateString('pt-BR')}</small></span><button data-sc="open:${esc(e.key)}">Abrir</button><button data-sc="del:${esc(e.key)}" aria-label="Excluir">×</button></div>`).join('') || '<small>Nenhuma cena guardada.</small>'}</div></details>
    <details data-sec="enc" ${st.open.enc ? 'open' : ''}><summary>Encontro</summary>
      <label>Ambiente${sel('scPool', Object.entries(EN.POOL_LABEL), s?.meta?.pool || 'grassland')}</label>
      <label>Dificuldade${sel('scDiff', Object.entries(EN.DIFFICULTIES).map(([k, v]) => [k, v.label]), 'medium')}</label>
      <p class="charMuted">Grupo: ${partyLevels().length} personagem(ns), níveis ${partyLevels().join(', ')}.</p>
      <div class="bbSceneRow"><button data-sc="roll">Sortear</button><button data-sc="add">Adicionar ao tabuleiro</button></div>
      <label>Viagem (horas)<input id="scHours" type="number" min="1" max="240" value="24"></label><div class="bbSceneRow"><button data-sc="travel">Rolar chance de encontro</button></div>
      <div id="scEnc"></div></details>
    <details data-sec="end" ${st.open.end ? 'open' : ''}><summary>Fim do combate · descanso</summary>
      <div class="bbSceneRow"><button data-sc="end">Encerrar combate e calcular recompensas</button></div><div id="scEnd"></div>
      <label>Dados de vida por personagem<input id="scDice" type="number" min="0" max="20" value="2"></label>
      <div class="bbSceneRow"><button data-sc="short">Descanso curto</button><button data-sc="long">Descanso longo</button></div></details>`;
    renderEnc(); renderEnd();
  }
  function renderEnc() {
    const el = panel.querySelector('#scEnc'); if (!el) return; const e = st.enc;
    el.innerHTML = e ? (e.groups.length ? `<div class="bbEnc ${esc(e.label || '')}"><b>${esc(e.poolLabel)} · ${esc(EN.DIFFICULTIES[e.difficulty]?.label || '')}</b>${e.groups.map((g) => `<div>${g.count}× ${esc(g.name)} <small>ND ${esc(g.cr)} · ${g.xp} XP</small></div>`).join('')}<small>XP bruto ${e.raw} · ajustado ${e.adjusted} / orçamento ${e.budget} (${esc({trivial: 'trivial', easy: 'fácil', medium: 'médio', hard: 'difícil', deadly: 'mortal'}[e.label] || '')})</small></div>` : `<p class="charMuted">${esc(e.note || 'Nada encontrado.')}</p>`) : '';
  }
  function renderEnd() {
    const el = panel.querySelector('#scEnd'); if (!el) return; const sm = st.summary;
    el.innerHTML = sm ? `<div class="bbEnc"><b>${sm.dead.length} derrotado(s) · ${sm.total} XP</b>${sm.dead.map((m) => `<div>${esc(m.name)} <small>ND ${m.cr} · ${m.xp} XP</small></div>`).join('')}<div>Cada personagem recebe <b>${sm.share} XP</b> (${sm.party.length}).</div><div>Moedas: <b>${esc(EN.coinsText(sm.loot.coins))}</b></div>${sm.loot.items.map((i) => `<div>★ ${esc(i.name)} <small>${esc(i.rarity)} · de ${esc(i.from)}</small></div>`).join('')}<div class="bbSceneRow">${sm.applied ? '<small>Recompensas entregues.</small>' : '<button data-sc="apply">Entregar XP e saque às fichas</button>'}<button data-sc="clean">Remover derrotados e encerrar</button></div></div>` : '';
  }
  panel.addEventListener('toggle', (ev) => { const d = ev.target.closest?.('details[data-sec]'); if (d) st.open[d.dataset.sec] = d.open; }, true);
  panel.addEventListener('change', (ev) => {
    const s = st.scene, t = ev.target;
    if (t.id === 'scAmbient' && s) { s.ambient = t.value; st.cacheKey = ''; redraw(); autosave(); }
    if (t.id === 'scFog' && s) { s.fog = t.value; st.cacheKey = ''; redraw(); autosave(); }
    if (t.id === 'scLight') { const tok = getSelected(); if (!tok) return toast('Selecione um token.', true); tok.light = LIGHTS[t.value] ? {bright: LIGHTS[t.value].bright, dim: LIGHTS[t.value].dim} : null; st.cacheKey = ''; save(); redraw(); }
  });
  panel.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-sc]'); if (!b || !panel.contains(b)) return; const [cmd, arg] = b.dataset.sc.split(/:(.*)/s);
    if (cmd === 'save') saveCurrent();
    else if (cmd === 'clear') { setScene(null); }
    else if (cmd === 'open') openSaved(arg);
    else if (cmd === 'del') removeSaved(arg);
    else if (cmd === 'roll') await rollEncounter({pool: panel.querySelector('#scPool')?.value, difficulty: panel.querySelector('#scDiff')?.value});
    else if (cmd === 'add') addEncounterToBoard();
    else if (cmd === 'travel') { const hours = num(panel.querySelector('#scHours')?.value, 24), hits = EN.travelEncounters({hours}); toast(hits.length ? `${hits.length} encontro(s) no caminho (turnos ${hits.map((h) => h.watch).join(', ')}).` : 'Viagem tranquila: nenhum encontro.'); if (hits.length) await rollEncounter({pool: panel.querySelector('#scPool')?.value, difficulty: panel.querySelector('#scDiff')?.value}); }
    else if (cmd === 'end') await endCombat();
    else if (cmd === 'apply') applyRewards();
    else if (cmd === 'clean') cleanDefeated();
    else if (cmd === 'short') shortRestAll(num(panel.querySelector('#scDice')?.value, 0));
    else if (cmd === 'long') longRestAll();
  });

  return {setScene, getScene, sets, blocked, drawBackground, drawFog, hidden, render, saveCurrent, openSaved, getSaved, listSaved, removeSaved, autosave, rollEncounter, endCombat, partyLevels, loadPools};
}
