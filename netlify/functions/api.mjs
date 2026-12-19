// 연말 우체국 API (Netlify Functions v2 + Netlify Blobs)
//   POST /api/cards           { card, key }   → 엽서 저장, 보낸 사람 우체통에 추가
//   POST /api/open            { id, key }     → 엽서 열기, 받은 사람 우체통에 추가 + 읽음 표시
//   POST /api/mailbox         { key }         → 내 우체통(보낸/받은)
//   POST /api/mailbox/remove  { key, box, id }
//   GET  /api/health
import { getStore } from '@netlify/blobs';

const THEMES = new Set(['snowman', 'tree', 'sheep', 'sunrise', 'sun', 'teacup', 'dog', 'cat', 'flowers', 'book', 'house', 'bicycle', 'birds', 'gift', 'cake', 'star', 'moon', 'butterfly']);
const PAPERS = new Set(['cream', 'ivory', 'kraft', 'sky', 'rose']);
const FONTS = new Set(['pen', 'gaegu', 'melody']);
const CATS = new Set(['prof', 'family', 'friend', 'colleague', 'etc']);
const SPRINKLES = new Set(['', 'hearts', 'flakes', 'sparkles']);
const KEY_RE = /^[A-Za-z0-9]{16,48}$/;
const ID_RE = /^[A-Za-z0-9]{6,20}$/;
const MAX_BOX = 500;
const COLORS = new Set(['ink', 'red', 'green', 'navy', 'blue', 'sky', 'yellow', 'orange', 'pink', 'brown', 'gray', 'purple', 'cream']);
const BGS = new Set(['cream', 'navy', 'green', 'red', 'sky', 'mustard']);
const PATH_RE = /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s-]+$/;
const num = (v) => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 2000 ? Math.round(v * 10) / 10 : null);
function cleanShape(o) {
  if (!o || typeof o !== 'object' || !['path', 'circle', 'ellipse', 'rect'].includes(o.t)) return null;
  const col = (c) => (COLORS.has(c) ? c : null);
  const sh = { t: o.t, s: col(o.s), f: col(o.f), fs: o.fs === 'hatch' ? 'hatch' : 'solid' };
  if (!sh.s && !sh.f) sh.s = 'ink';
  const w = num(o.w);
  sh.w = w == null ? 2.4 : Math.min(8, Math.max(0.8, w));
  if (Array.isArray(o.tr) && o.tr.length === 4 && o.tr.every((v) => num(v) != null)) sh.tr = [num(o.tr[0]), num(o.tr[1]), Math.min(4, Math.max(0.1, num(o.tr[2]))), o.tr[3] ? 1 : 0];
  if (o.t === 'path') {
    if (typeof o.d !== 'string' || o.d.length > 1500 || !PATH_RE.test(o.d)) return null;
    sh.d = o.d.trim();
  } else {
    const keys = { circle: ['cx', 'cy', 'r'], ellipse: ['cx', 'cy', 'rx', 'ry'], rect: ['x', 'y', 'width', 'height'] }[o.t];
    for (const k of keys) { const v = num(o[k]); if (v == null) return null; sh[k] = v; }
    if (o.t === 'rect' && num(o.rx) != null) sh.rx = num(o.rx);
  }
  return sh;
}
function cleanArt(a) {
  if (!a || typeof a !== 'object' || !Array.isArray(a.shapes)) return null;
  const shapes = a.shapes.slice(0, 260).map(cleanShape).filter(Boolean);
  if (shapes.length < 2) return null;
  return { title: typeof a.title === 'string' ? a.title.slice(0, 40) : '', bg: BGS.has(a.bg) ? a.bg : 'cream', shapes };
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

function randId(n) {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const a = crypto.getRandomValues(new Uint8Array(n));
  return [...a].map((x) => abc[x % abc.length]).join('');
}
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max).trim() : '');
const pick = (v, set, def) => (set.has(v) ? v : def);

function sanitize(c = {}) {
  return {
    to: str(c.to, 30),
    from: str(c.from, 30),
    message: str(c.message, 1000),
    category: pick(c.category, CATS, 'etc'),
    theme: pick(c.theme, THEMES, 'snowman'),
    sprinkle: pick(c.sprinkle ?? '', SPRINKLES, ''),
    paper: pick(c.paper, PAPERS, 'cream'),
    font: pick(c.font, FONTS, 'pen'),
    art: cleanArt(c.art),
    replyTo: typeof c.replyTo === 'string' && ID_RE.test(c.replyTo) ? c.replyTo : null,
  };
}
// 보낸 사람 열쇠는 절대 밖으로 내보내지 않음
const pub = ({ senderKey, ...rest }) => rest;

async function readBody(req) {
  const text = await req.text();
  if (text.length > 120000) throw Object.assign(new Error('too_large'), { status: 413 });
  try { return JSON.parse(text || '{}'); } catch { throw Object.assign(new Error('bad_json'), { status: 400 }); }
}

async function getBox(boxes, key) {
  return (await boxes.get(key, { type: 'json' })) || { sent: [], received: [] };
}
async function addToBox(boxes, key, which, id) {
  const box = await getBox(boxes, key);
  if (box[which].some((x) => x.id === id)) return false;
  box[which].unshift({ id, at: new Date().toISOString() });
  box[which] = box[which].slice(0, MAX_BOX);
  await boxes.setJSON(key, box);
  return true;
}

export async function handle(req, { cards, boxes }) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api/, '').replace(/\/+$/, '') || '/';

  try {
    if (path === '/health') return json({ ok: true });
    if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
    const body = await readBody(req);
    const key = typeof body.key === 'string' && KEY_RE.test(body.key) ? body.key : null;

    if (path === '/cards') {
      if (!key) return json({ error: 'bad_key' }, 400);
      const card = sanitize(body.card);
      if (!card.message || !card.to || !card.from) return json({ error: 'empty' }, 400);
      let id = randId(10);
      while (await cards.get(id)) id = randId(10);
      const full = { ...card, id, createdAt: new Date().toISOString(), openedAt: null, senderKey: key };
      await cards.setJSON(id, full);
      await addToBox(boxes, key, 'sent', id);
      return json({ id });
    }

    if (path === '/open') {
      const id = typeof body.id === 'string' && ID_RE.test(body.id) ? body.id : null;
      if (!id) return json({ error: 'not_found' }, 404);
      const card = await cards.get(id, { type: 'json' });
      if (!card) return json({ error: 'not_found' }, 404);
      const isMine = !!key && key === card.senderKey;
      let added = false;
      if (!isMine && key) {
        added = await addToBox(boxes, key, 'received', id);
        if (!card.openedAt) {
          card.openedAt = new Date().toISOString();
          await cards.setJSON(id, card);
        }
      }
      return json({ card: pub(card), isMine, added });
    }

    if (path === '/mailbox') {
      if (!key) return json({ error: 'bad_key' }, 400);
      const box = await getBox(boxes, key);
      const load = async (list) => {
        const out = await Promise.all(list.map((x) => cards.get(x.id, { type: 'json' }).catch(() => null)));
        return out.filter(Boolean);
      };
      const [sent, received] = await Promise.all([load(box.sent), load(box.received)]);
      return json({
        sent: sent.map((c) => ({ ...pub(c), opened: !!c.openedAt })),
        received: received.map((c) => {
          const { openedAt, ...rest } = pub(c);
          return rest;
        }),
      });
    }

    if (path === '/mailbox/remove') {
      if (!key) return json({ error: 'bad_key' }, 400);
      const which = body.box === 'sent' ? 'sent' : 'received';
      const box = await getBox(boxes, key);
      box[which] = box[which].filter((x) => x.id !== body.id);
      await boxes.setJSON(key, box);
      return json({ ok: true });
    }

    return json({ error: 'not_found' }, 404);
  } catch (e) {
    if (e.status) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: 'server_error' }, 500);
  }
}

export default async (req) =>
  handle(req, {
    cards: getStore({ name: 'cards', consistency: 'strong' }),
    boxes: getStore({ name: 'mailboxes', consistency: 'strong' }),
  });

export const config = { path: '/api/*' };
