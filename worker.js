/**
 * Nativski lead relay: accepts the site form, sends a Telegram message.
 *
 * Deploy as a Cloudflare Worker with two secrets:
 *   BOT_TOKEN  - bot token from BotFather (never put this in the website)
 *   CHAT_ID    - Telegram chat ID that should receive leads
 *
 * The site posts JSON to this Worker. The Worker keeps the token server-side.
 */

const ALLOWED_ORIGINS = new Set([
  'https://nativski.pro',
  'https://www.nativski.pro',
  'http://127.0.0.1:4173',
  'http://localhost:4173',
]);

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : 'https://nativski.pro';
    const cors = {
      'Access-Control-Allow-Origin': allowOrigin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Accept',
      'Vary': 'Origin',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }
    if (request.method !== 'POST') {
      return json({ ok: false, error: 'Method not allowed' }, 405, cors);
    }
    if (!env.BOT_TOKEN || !env.CHAT_ID) {
      return json({ ok: false, error: 'Relay is not configured' }, 500, cors);
    }

    let data;
    const type = request.headers.get('content-type') || '';
    try {
      if (type.includes('application/json')) {
        data = await request.json();
      } else {
        const form = await request.formData();
        data = Object.fromEntries(form.entries());
      }
    } catch {
      return json({ ok: false, error: 'Bad request' }, 400, cors);
    }

    if (data._honey) {
      // Bot trap. Pretend success and do not forward.
      return json({ ok: true }, 200, cors);
    }

    const name = text(data.name, 100);
    const contact = text(data.contact, 120);
    const channel = ['telegram', 'whatsapp', 'email'].includes(data.channel) ? data.channel : 'telegram';
    const goal = text(data.goal, 120) || 'Пробный урок';

    if (!name || !contact) {
      return json({ ok: false, error: 'Name and contact are required' }, 422, cors);
    }

    const message = [
      '<b>Новая заявка с nativski.pro</b>',
      '',
      `<b>Имя:</b> ${escapeHtml(name)}`,
      `<b>Канал:</b> ${escapeHtml(channel)}`,
      `<b>Контакт:</b> ${escapeHtml(contact)}`,
      `<b>Цель:</b> ${escapeHtml(goal)}`,
      '',
      `<i>${escapeHtml(new Date().toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' }))} МСК</i>`,
    ].join('\n');

    let telegram;
    try {
      telegram = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: env.CHAT_ID,
          text: message,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
      });
    } catch {
      return json({ ok: false, error: 'Telegram is unreachable' }, 502, cors);
    }

    const result = await telegram.json().catch(() => ({}));
    if (!telegram.ok || !result.ok) {
      return json({ ok: false, error: 'Telegram did not accept the message' }, 502, cors);
    }

    if (!type.includes('application/json')) {
      return Response.redirect('https://nativski.pro/contacts/?sent=1', 303);
    }
    return json({ ok: true }, 200, cors);
  },
};

function text(value, max) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });
}
