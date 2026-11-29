// Silvengard · ligação entre mapa, Visão Local, Jornadas e o tabuleiro tático.
import * as SC from './scene-core.js?v=7';
import * as EN from './encounter-core.js?v=7';

const num = (v, f = 0) => (Number.isFinite(Number(v)) ? Number(v) : f);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

export function initBattleLink({board, characters, localBattle, street, D, toast, title, cellAt}) {
  const api = {
    /** Dentro da Visão Local: leva a vila e o terreno exatos para o tabuleiro. */
    async fightHere() {
      const info = localBattle.streetInfo();
      if (!info) { toast('Entre na Visão Local para usar "Lutar aqui".', true); return; }
      const scene = localBattle.build(info);
      street().exit();
      await board.openWithScene(scene);
      toast('Campo de batalha gerado a partir da Visão Local.');
    },
    /** A partir de um ponto do mapa (ou cidade). Reabre a cena guardada desse local, se existir. */
    async openAt(mx, my, {cityId = null, pool = null, difficulty = 'medium', roll = false} = {}) {
      const key = SC.sceneKey({cityId, mx, my}), saved = board.scenes.getSaved(key);
      if (saved && !roll) { await board.open(); board.scenes.openSaved(key); return; }
      const scene = await localBattle.fromMap(mx, my, cityId);
      if (pool) scene.meta.pool = pool;
      await board.openWithScene(scene);
      if (roll) await board.scenes.rollEncounter({pool: scene.meta.pool, difficulty});
    },
    async openForCity(cityId) {
      const city = D.cities.find((c) => c.i === cityId); if (!city) return;
      if (!board.scenes.getSaved(SC.sceneKey({cityId}))) toast('Preparando o campo de batalha…');
      await api.openAt(city.x, city.y, {cityId});
    },
  };

  /* ---------- botão ⚔ Lutar aqui na Visão Local ---------- */
  function ensureStreetButton() {
    const hud = document.querySelector('#streetHud'); if (!hud || hud.querySelector('#svBattle')) return;
    const exit = hud.querySelector('#svExit'), b = document.createElement('button');
    b.id = 'svBattle'; b.type = 'button'; b.textContent = '⚔ Lutar aqui'; b.title = 'Abrir o tabuleiro tático neste ponto';
    b.addEventListener('click', () => api.fightHere());
    if (exit?.parentElement) exit.parentElement.insertBefore(b, exit); else hud.append(b);
  }

  /* ---------- encontros ao longo da rota das Jornadas ---------- */
  const asXY = (p) => (Array.isArray(p) ? [p[0], p[1]] : [p.x, p.y]);
  function pointAt(points, frac) {
    const pts = points.map(asXY), cum = [0]; for (let i = 1; i < pts.length; i += 1) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const target = cum[cum.length - 1] * Math.max(0, Math.min(1, frac)); let i = 1; while (i < cum.length - 1 && cum[i] < target) i += 1;
    const len = cum[i] - cum[i - 1] || 1, t = (target - cum[i - 1]) / len; return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
  }
  async function planTravel() {
    const info = window.__journeyRoute?.(), pts = info?.route?.points || []; if (pts.length < 2) { toast('Trace uma rota nas Jornadas primeiro.', true); return; }
    const sim = info.sim || {}, days = Math.max(1, Math.ceil(num(Array.isArray(sim.days) ? sim.days.length : sim.days ?? sim.totalDays, 1)));
    const pools = await board.scenes.loadPools(), levels = board.scenes.partyLevels(), found = [];
    for (let d = 0; d < days; d += 1) {
      const hits = EN.travelEncounters({hours: 8});
      for (const h of hits) {
        const [x, y] = pointAt(pts, (d + (h.watch - .5) / 2) / days), cell = cellAt(x, y), land = !!cell && cell.h >= 20;
        const pool = EN.poolFor({biome: cell?.biome ?? 4, h: cell?.h ?? 30, coastal: !land});
        const p = pools.find((q) => q.id === pool) || pools[0];
        const enc = EN.buildEncounter({pool: (p?.combatants || []).map((c) => ({name: c.name, cr: c.cr, xp: c.xp})), levels, difficulty: 'medium'});
        found.push({day: d + 1, x, y, pool, enc});
      }
    }
    showTravel(found, days);
  }
  function showTravel(found, days) {
    document.querySelector('#journeyEnc')?.remove();
    const el = document.createElement('div'); el.id = 'journeyEnc'; el.className = 'journeyEncOverlay';
    el.innerHTML = `<div class="journeyEncCard"><div class="eyebrow">ENCONTROS NO CAMINHO</div><h3>${days} dia(s) de viagem</h3>${found.length ? found.map((f, i) => `<div class="journeyEncRow"><b>Dia ${f.day} · ${esc(EN.POOL_LABEL[f.pool])}</b><span>${f.enc.groups.map((g) => `${g.count}× ${esc(g.name)}`).join(', ') || 'nada encontrado'}</span><small>${f.enc.adjusted} XP ajustado · orçamento ${f.enc.budget}</small><button data-je="${i}">Abrir no tabuleiro</button></div>`).join('') : '<p>Viagem tranquila: nenhum encontro sorteado.</p>'}<div class="journeyEncActions"><button data-je="again">Rolar de novo</button><button data-je="close">Fechar</button></div></div>`;
    document.body.append(el);
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-je]'); if (!b) return; const k = b.dataset.je;
      if (k === 'close') el.remove(); else if (k === 'again') { el.remove(); planTravel(); }
      else { const f = found[Number(k)]; el.remove(); await api.openAt(f.x, f.y, {pool: f.pool, roll: true}); }
    });
  }
  function ensureJourneyButton() {
    const body = document.querySelector('#journeys #journeyBody'); if (!body || body.querySelector('[data-journey-encounter]')) return;
    const wrap = document.createElement('div'); wrap.className = 'journeyEncBox';
    wrap.innerHTML = '<button type="button" data-journey-encounter>⚔ Sortear encontros do caminho</button>';
    body.append(wrap);
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-journey-encounter]')) planTravel(); });

  new MutationObserver(() => { ensureStreetButton(); ensureJourneyButton(); }).observe(document.body, {childList: true, subtree: true});
  ensureStreetButton(); ensureJourneyButton();
  window.__battle = api;
  return api;
}
