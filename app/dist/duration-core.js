// Silvengard · durações de condições e efeitos em rodadas (puro).
export function parseDurationRounds(text) {
  const t = String(text || '').toLowerCase();
  if (!t || /instant/.test(t)) return 0;
  if (/until dispelled|special|permanent/.test(t)) return null;
  const m = /(\d+)\s*(round|minute|hour|day|rodada|minuto|hora|dia)/.exec(t); if (!m) return null;
  const n = Number(m[1]), unit = m[2];
  return /round|rodada/.test(unit) ? n : /minute|minuto/.test(unit) ? n * 10 : /hour|hora/.test(unit) ? n * 600 : n * 14400;
}
export const hasSaveEnd = (description) => /(at the end of each of (?:its|their|the target's|your) turns?[^.]{0,90}saving throw|repeat the saving throw at the end|another (?:\w+ )?saving throw (?:at the end|to end)|repete a salvaguarda ao fim)/i.test(String(description || ''));

let counter = 1;
/** Registra um estado temporário no token e garante a chave em conditions/effects. */
export function startTimer(token, {kind = 'effect', key, label = key, rounds = null, source = token.id, saveEnd = null}) {
  token.timers ||= []; token.conditions ||= []; token.effects ||= [];
  const list = kind === 'condition' ? token.conditions : token.effects;
  if (!list.includes(key)) list.push(key);
  token.timers = token.timers.filter((t) => !(t.kind === kind && t.key === key && t.source === source));
  const timer = {id: `t${Date.now().toString(36)}${counter++}`, kind, key, label, rounds, source, saveEnd};
  token.timers.push(timer); return timer;
}
export function endTimer(token, timer) {
  token.timers = (token.timers || []).filter((t) => t.id !== timer.id);
  const still = token.timers.some((t) => t.kind === timer.kind && t.key === timer.key);
  if (!still) { const field = timer.kind === 'condition' ? 'conditions' : 'effects'; token[field] = (token[field] || []).filter((k) => k !== timer.key); }
}
/** No início do turno de `actor`: reduz as durações que ele originou. Retorna os que acabaram. */
export function tickStartOfTurn(tokens, actor) {
  const ended = [];
  for (const t of tokens) for (const timer of [...(t.timers || [])]) {
    if (timer.source !== actor.id || timer.saveEnd || timer.rounds == null) continue;
    timer.rounds -= 1; if (timer.rounds <= 0) { endTimer(t, timer); ended.push({token: t, timer}); }
  }
  return ended;
}
export const pendingEndSaves = (token) => (token.timers || []).filter((t) => t.saveEnd);
export function dropFromSource(tokens, sourceId) {
  const dropped = [];
  for (const t of tokens) for (const timer of [...(t.timers || [])]) if (timer.source === sourceId && timer.fromConcentration) { endTimer(t, timer); dropped.push({token: t, timer}); }
  return dropped;
}
export const timerText = (t) => `${t.label}${t.rounds != null ? ` ${t.rounds}r` : ''}${t.saveEnd ? ' ⟳' : ''}`;
