// Despierta a la secretaria (tarea programada de Claude con disparador por API) apenas hay algo nuevo,
// en lugar de esperar a la próxima revisión programada. Usa el plan de Claude de Tomi, no una API paga.
//
// Variables:
//   FIRE_URL    URL "Fire URL" del disparador por API de la tarea (https://api.anthropic.com/v1/claude_code/routines/trig_.../fire)
//   FIRE_TOKEN  token del disparador (sk-ant-oat01-...)
//
// Junta los avisos que llegan seguidos (espera DEBOUNCE_MS desde el último) y respeta un máximo por hora,
// porque cada tarea acepta como mucho 30 disparos por hora.

const FIRE_URL = process.env.FIRE_URL;
const FIRE_TOKEN = process.env.FIRE_TOKEN;
const DEBOUNCE_MS = Number(process.env.FIRE_DEBOUNCE_MS || 20000);
const MAX_POR_HORA = Number(process.env.FIRE_MAX_POR_HORA || 20);

export const despertarHabilitado = Boolean(FIRE_URL && FIRE_TOKEN);

let timer = null;
let motivos = [];
const disparos = []; // timestamps de los últimos disparos

export function despertar(motivo, log) {
  if (!despertarHabilitado) return false;
  motivos.push(motivo);
  clearTimeout(timer);
  timer = setTimeout(() => disparar(log).catch((err) => log.error({ err: err.message }, 'No pude despertar a la secretaria')), DEBOUNCE_MS);
  return true;
}

async function disparar(log) {
  const ahora = Date.now();
  while (disparos.length && ahora - disparos[0] > 3600e3) disparos.shift();
  if (disparos.length >= MAX_POR_HORA) {
    // Se pasó del máximo: reintenta cuando se libere un lugar (los mensajes siguen esperando en la clave "in").
    const espera = 3600e3 - (ahora - disparos[0]) + 1000;
    log.warn({ espera }, 'Máximo de disparos por hora alcanzado, reintento más tarde');
    clearTimeout(timer);
    timer = setTimeout(() => disparar(log).catch(() => {}), espera);
    return;
  }
  const texto = `Hay novedades en el buzón (clave "in"): ${[...new Set(motivos)].join(', ')}.`;
  motivos = [];
  for (let intento = 1; intento <= 3; intento++) {
    const r = await fetch(FIRE_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${FIRE_TOKEN}`,
        'anthropic-version': '2023-06-01',
        'anthropic-beta': 'experimental-cc-routine-2026-04-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text: texto }),
      signal: AbortSignal.timeout(30000),
    }).catch((err) => ({ ok: false, status: 0, text: async () => err.message }));
    if (r.ok) {
      disparos.push(Date.now());
      log.info('Secretaria despertada');
      return;
    }
    const body = await r.text();
    log.warn({ status: r.status, body: body.slice(0, 300), intento }, 'Falló el disparo de la secretaria');
    // 4xx que no son 429 no se arreglan reintentando (token mal, tarea pausada).
    if (r.status >= 400 && r.status < 500 && r.status !== 429) return;
    await new Promise((res) => setTimeout(res, 15000 * intento));
  }
}
