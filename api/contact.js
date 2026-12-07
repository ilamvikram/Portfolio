/**
 * Vercel serverless function: POST /api/contact
 * Body: { name, email?, message, website? }   (website is a honeypot and must stay empty)
 * Sends the message to the owner's WhatsApp through CallMeBot.
 * Environment: CALLMEBOT_PHONE (e.g. +919385375007), CALLMEBOT_APIKEY
 */
'use strict';

const LIMITS = { name: 80, email: 120, message: 1000 };
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map(); // ip -> timestamps (resets when the function instance is recycled)

/** Removes control characters, trims and cuts to a maximum length. */
function clean(value, max) {
  return String(value == null ? '' : value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max);
}

function buildText(name, email, message) {
  return ['New message from your portfolio', 'Name: ' + name, email ? 'Email: ' + email : null, '', message]
    .filter((line) => line !== null)
    .join('\n');
}

function tooMany(ip, now) {
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_PER_WINDOW;
}

async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'method-not-allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch (e) {
      body = null;
    }
  }
  if (!body || typeof body !== 'object') {
    return res.status(400).json({ ok: false, error: 'bad-request' });
  }

  // bots fill the hidden field: pretend it worked and do nothing
  if (clean(body.website, 50) !== '') {
    return res.status(200).json({ ok: true });
  }

  const name = clean(body.name, LIMITS.name);
  const email = clean(body.email, LIMITS.email);
  const message = clean(body.message, LIMITS.message);
  if (!name || !message) {
    return res.status(400).json({ ok: false, error: 'name-and-message-required' });
  }

  const phone = process.env.CALLMEBOT_PHONE;
  const apikey = process.env.CALLMEBOT_APIKEY;
  if (!phone || !apikey) {
    return res.status(500).json({ ok: false, error: 'not-configured' });
  }

  const forwarded = req.headers && req.headers['x-forwarded-for'];
  const ip = String(forwarded || (req.socket && req.socket.remoteAddress) || 'unknown').split(',')[0].trim();
  if (tooMany(ip, Date.now())) {
    return res.status(429).json({ ok: false, error: 'too-many-requests' });
  }

  const url =
    'https://api.callmebot.com/whatsapp.php?phone=' + encodeURIComponent(phone) +
    '&text=' + encodeURIComponent(buildText(name, email, message)) +
    '&apikey=' + encodeURIComponent(apikey);

  try {
    const upstream = await fetch(url);
    if (!upstream.ok) {
      return res.status(502).json({ ok: false, error: 'whatsapp-gateway-error' });
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(502).json({ ok: false, error: 'whatsapp-gateway-unreachable' });
  }
}

module.exports = handler;
module.exports.buildText = buildText;
module.exports.clean = clean;
module.exports.hits = hits;
