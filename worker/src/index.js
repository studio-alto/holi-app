import { buildPushHTTPRequest } from '@pushforge/builder';

const ADMIN_CONTACT = 'mailto:hello@holi-wellness.com';

const REMINDER_COPY = {
  med: (item) => ({
    title: `💊 ¡Hora de tu ${item.label}!`,
    body: `${item.dose || ''}${item.notes ? ' · ' + item.notes : ''}`.trim() || 'Es hora de tu medicamento.',
  }),
  sun: () => ({ title: '☀️ ¡Bloqueador solar!', body: 'No olvides tu SPF antes de salir.' }),
  water: () => ({ title: '💧 ¡Hora de hidratarte!', body: 'Un vaso de agua ahora te hace bien.' }),
  exercise: () => ({ title: '💪 ¡Hora de tu rutina!', body: 'No pierdas tu racha, cada set cuenta.' }),
  weekly: () => ({ title: '📊 Tu semana en Holí', body: 'Mira cuántos días te cuidaste esta semana.' }),
  test: () => ({ title: '✨ ¡Notificaciones activadas!', body: 'Así te llegarán tus recordatorios de Holí.' }),
  frase: (item) =>
    item.label === 'noche'
      ? { title: '🌙 Tu frase de esta noche', body: 'Un momento de calma antes de dormir. Ábrela en Holí.' }
      : { title: '☀️ Tu frase de hoy', body: 'Empieza el día con una intención bonita. Ábrela en Holí.' },
};

// Pantalla de la app que abre cada tipo de notificación.
const SCREEN_FOR_TYPE = { med: 'meds', sun: 'piel', water: 'agua', exercise: 'ejercicio', frase: 'devocional', weekly: 'semana' };

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders() },
  });
}

// { date: 'YYYY-MM-DD', hm: 'HH:MM' } in the device's own timezone, so a
// reminder scheduled for "08:00" fires at 8am local time, not UTC.
function nowInTZ(tz) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const get = (type) => parts.find((p) => p.type === type).value;
    return { date: `${get('year')}-${get('month')}-${get('day')}`, hm: `${get('hour')}:${get('minute')}` };
  } catch {
    const d = new Date();
    return {
      date: d.toISOString().slice(0, 10),
      hm: `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`,
    };
  }
}

async function sendPush(env, subscription, item) {
  const copy = (REMINDER_COPY[item.type] || REMINDER_COPY.med)(item);
  const { endpoint, headers, body } = await buildPushHTTPRequest({
    privateJWK: JSON.parse(env.VAPID_PRIVATE_KEY),
    subscription,
    message: {
      payload: { ...copy, url: `/?screen=${SCREEN_FOR_TYPE[item.type] || 'home'}` },
      adminContact: ADMIN_CONTACT,
      options: { ttl: 3600, urgency: 'high' },
    },
  });
  return fetch(endpoint, { method: 'POST', headers, body });
}

async function processEntry(env, storageKey) {
  const raw = await env.HOLI_PUSH.get(storageKey);
  if (!raw) return;

  const entry = JSON.parse(raw);
  const { date, hm } = nowInTZ(entry.tz);
  entry.lastSent = entry.lastSent || {};

  let changed = false;
  let expired = false;

  // Margen de 15 minutos: si el cron de Cloudflare se salta un minuto, o la
  // hora se programó justo antes, el recordatorio igual sale (una vez al día).
  const toMin = (t) => {
    const [h, m] = String(t || '').split(':').map(Number);
    return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : NaN;
  };
  const nowMin = toMin(hm);

  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();

  for (const item of entry.schedule || []) {
    if (typeof item.day === 'number' && item.day !== weekday) continue;
    const diff = nowMin - toMin(item.time);
    if (!(diff >= 0 && diff <= 15)) continue;
    const sentKey = `${item.type}:${item.label}:${item.time}`;
    if (entry.lastSent[sentKey] === date) continue;

    try {
      const res = await sendPush(env, entry.subscription, item);
      if (res.status === 404 || res.status === 410) {
        expired = true;
        break;
      }
      entry.lastSent[sentKey] = date;
      changed = true;
    } catch (err) {
      // A bad subscription or a transient signing/network error shouldn't
      // stop the other reminders in this entry (or other people's entries)
      // from being processed this minute — just skip this one and retry
      // next run.
      console.error(`push failed for ${sentKey}:`, err);
    }
  }

  if (expired) {
    await env.HOLI_PUSH.delete(storageKey);
  } else if (changed) {
    await env.HOLI_PUSH.put(storageKey, JSON.stringify(entry));
  }
}

async function handleTest(request, env) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ ok: false, error: 'invalid JSON' }, 400);
  }
  const { subscription } = payload || {};
  if (!subscription || !subscription.endpoint) return json({ ok: false, error: 'missing subscription' }, 400);
  if (!env.VAPID_PRIVATE_KEY) return json({ ok: false, error: 'missing VAPID_PRIVATE_KEY' }, 500);
  try {
    const res = await sendPush(env, subscription, { type: 'test', label: 'test' });
    const text = res.ok ? '' : await res.text();
    return json({ ok: res.ok, status: res.status, detail: text.slice(0, 300) }, res.ok ? 200 : 502);
  } catch (err) {
    return json({ ok: false, error: String(err && err.message ? err.message : err) }, 500);
  }
}

async function handleSubscribe(request, env) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: 'invalid JSON' }, 400);
  }

  const { subscription, schedule, tz } = payload || {};
  if (!subscription || !subscription.endpoint) {
    return json({ error: 'missing subscription' }, 400);
  }

  const storageKey = subscription.endpoint;
  const existingRaw = await env.HOLI_PUSH.get(storageKey);
  const existing = existingRaw ? JSON.parse(existingRaw) : {};

  await env.HOLI_PUSH.put(
    storageKey,
    JSON.stringify({
      subscription,
      schedule: schedule || [],
      tz: tz || 'UTC',
      lastSent: existing.lastSent || {},
    })
  );

  return json({ ok: true, count: (schedule || []).length, tz: tz || 'UTC' });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders() });
    }

    const url = new URL(request.url);

    if (url.pathname === '/api/subscribe' && request.method === 'POST') {
      return handleSubscribe(request, env);
    }

    // Envía una notificación de prueba al instante a este dispositivo.
    if (url.pathname === '/api/test' && request.method === 'POST') {
      return handleTest(request, env);
    }

    return json({ error: 'not found' }, 404);
  },

  async scheduled(event, env, ctx) {
    const list = await env.HOLI_PUSH.list();
    for (const key of list.keys) {
      ctx.waitUntil(processEntry(env, key.name));
    }
  },
};
