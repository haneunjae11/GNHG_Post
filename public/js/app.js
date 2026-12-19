import {
  THEME_IDS, detectTheme, detectSprinkle, renderIll, renderCardArt, cleanArt,
  createLiveArt, installDefs, mailboxIcon, postboxSVG, postmarkSVG,
} from './illustrations.js';
import { composeScene } from './composer.js';

/* ==========================================================
   설정
   ========================================================== */
const PAPERS = { cream: '#f4ead3', ivory: '#faf4e4', kraft: '#e4cfa8', sky: '#e2e9e6', rose: '#f1dfd3' };
const PAPER_NAMES = { cream: '크림', ivory: '아이보리', kraft: '크라프트', sky: '하늘', rose: '장미' };
const FONTS = { pen: '나눔손글씨 펜', gaegu: '개구쟁이', melody: '하이멜로디' };
const MAX_MSG = 1000;

/* ==========================================================
   도우미
   ========================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app');
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const store = {
  get(k, def) { try { const v = localStorage.getItem(k); return v == null ? def : JSON.parse(v); } catch { return def; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장 공간 없음 */ } },
};
function randId(n) {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  return [...crypto.getRandomValues(new Uint8Array(n))].map((x) => abc[x % abc.length]).join('');
}
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), 2200);
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.append(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove(); return ok;
  }
}
const b64enc = (obj) => {
  let bin = '';
  new TextEncoder().encode(JSON.stringify(obj)).forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const b64dec = (s) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
};
const baseUrl = () => location.href.split('#')[0];
const dateOf = (card) => (card.createdAt ? new Date(card.createdAt) : new Date());
const fmtDate = (d) => `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;

/* ==========================================================
   상태
   ========================================================== */
const S = {
  server: false,
  key: store.get('yp_key', null),
  draft: store.get('yp_draft', null),
  replyTo: store.get('yp_reply', null),
  seen: new Set(store.get('yp_seen', [])),
  tplIdx: 0,
};
if (!S.key) { S.key = randId(24); store.set('yp_key', S.key); }
const blankDraft = () => ({
  to: '', from: store.get('yp_from', ''), message: '', art: null, seed: 0, paper: 'cream', font: 'pen',
});
if (!S.draft || !PAPERS[S.draft.paper]) S.draft = { ...blankDraft(), ...(S.draft || {}), paper: 'cream' };
const saveDraft = () => store.set('yp_draft', S.draft);
const markSeen = (id) => { S.seen.add(id); store.set('yp_seen', [...S.seen]); };

/* ==========================================================
   저장소 (서버 = Netlify Functions + Blobs / 로컬 = 이 브라우저)
   ========================================================== */
async function call(path, body) {
  const r = await fetch('/api' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'error'), { status: r.status });
  return j;
}
async function getJSON(url) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 2500);
  try {
    const r = await fetch(url, { signal: c.signal, cache: 'no-store' });
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; } finally { clearTimeout(t); }
}
const api = {
  async send(card) {
    if (S.server) {
      const { id } = await call('/cards', { card, key: S.key });
      return { id, link: `${baseUrl()}#/c/${id}` };
    }
    const full = { ...card, id: randId(10), createdAt: new Date().toISOString() };
    const sent = store.get('yp_local_sent', []);
    sent.unshift(full); store.set('yp_local_sent', sent);
    return { id: full.id, link: `${baseUrl()}#/v/${b64enc(full)}` };
  },
  open: (id) => call('/open', { id, key: S.key }),
  async mailbox() {
    if (S.server) return call('/mailbox', { key: S.key });
    return { sent: store.get('yp_local_sent', []), received: store.get('yp_local_recv', []) };
  },
  async remove(box, id) {
    if (S.server) return call('/mailbox/remove', { key: S.key, box, id });
    const k = box === 'sent' ? 'yp_local_sent' : 'yp_local_recv';
    store.set(k, store.get(k, []).filter((c) => c.id !== id));
    return { ok: true };
  },
};

/* ==========================================================
   빈티지 엽서 (앞면 / 뒷면)
   ========================================================== */
function greeting(text = '') {
  if (/새해|신년|2027|설날|해피\s?뉴\s?이어|new year/i.test(text)) return ['Happy New Year', '새해 복 많이 받으세요'];
  if (/크리스마스|성탄|메리|산타|christmas/i.test(text)) return ['Merry Christmas', '메리 크리스마스'];
  return ["Season's Greetings", '따뜻한 연말 보내세요'];
}
const greetHTML = (en) => en.split(' ').map(esc).join('<br>');
const capText = (card) => (card.art && card.art.title ? `— ${card.art.title}` : '');

function frontHTML(card, { animate = false, cls = '' } = {}) {
  const [en, ko] = greeting(card.message);
  return `<div class="pc front ${cls}" style="--card:${PAPERS[card.paper] || PAPERS.cream}">
    <div class="frame">
      <div class="art">${renderCardArt(card, { animate })}</div>
      <div class="side">
        <div class="greet">${greetHTML(en)}</div>
        <div class="greet-ko">${esc(ko)}</div>
        <div class="from-l">from</div>
        <div class="from-box">${esc(card.from || '…')}</div>
      </div>
    </div>
    <div class="cap">${esc(capText(card))}</div>
  </div>`;
}

function backHTML(card, { cls = '' } = {}) {
  const d = dateOf(card);
  const msg = card.message || '';
  return `<div class="pc back ${cls}" style="--card:${PAPERS[card.paper] || PAPERS.cream}"><div class="bin">
    <div class="head"><span class="sm">THIS SPACE FOR WRITING MESSAGES</span><span class="title">Post Card</span><span class="sm r">우 편 엽 서</span></div>
    <div class="grid">
      <div class="msg-col font-${FONTS[card.font] ? card.font : 'pen'}">
        <div class="to">To. ${esc(card.to || '')}</div>
        <div class="msg${msg ? '' : ' empty'}">${msg ? esc(msg) : '여기에 마음을 적어 주세요…'}</div>
        <div class="from">${card.from ? 'From. ' + esc(card.from) : ''}</div>
      </div>
      <div class="divider"></div>
      <div class="addr">
        <div class="stamp-area">
          <div class="stamp"><div class="stamp-in">${renderCardArt(card)}<div class="val"><span>KOREA</span><span>₩430</span></div></div></div>
          ${postmarkSVG(`${fmtDate(d)} KOREA`)}
        </div>
        <div class="lines font-${FONTS[card.font] ? card.font : 'pen'}">
          <div class="ln"><i>받는 분</i><b class="l-to">${esc(card.to || '')}</b></div>
          <div class="ln"><i>보내는 분</i><b class="l-from">${esc(card.from || '')}</b></div>
          <div class="ln"><i>보낸 날</i><b>${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.</b></div>
        </div>
      </div>
    </div>
  </div></div>`;
}

const envelopeHTML = (card) => `<div class="envelope">
    <div class="air">PAR AVION<small>항공 우편 · BY AIR MAIL</small></div>
    <div class="e-stamp">${renderCardArt(card)}</div>
    <div class="e-pm">${postmarkSVG(`${fmtDate(dateOf(card))} KOREA`)}</div>
    <div class="e-to">To. ${esc(card.to)}</div>
    <div class="e-from">from ${esc(card.from)}</div>
  </div>`;

/* ==========================================================
   1) 엽서 쓰기 → 2) 엽서가 완성되는 장면 → 3) 포장 → 4) 우체통
   ========================================================== */
const MK = { token: 0 };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const alive = (t) => t === MK.token;
function draftToCard(d) {
  return {
    to: d.to.trim(), from: d.from.trim(), message: d.message.trim(), category: '',
    theme: detectTheme(`${d.to} ${d.message}`), sprinkle: '', art: d.art || null,
    paper: d.paper, font: d.font, replyTo: S.replyTo ? S.replyTo.id : null,
    createdAt: new Date().toISOString(),
  };
}

async function requestArt(d) {
  const fallback = () => cleanArt(composeScene({ text: d.message, to: d.to, category: '', seed: d.seed || 0 }));
  if (!S.server) return fallback();
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 35000);
  try {
    const r = await fetch('/api/draw', {
      method: 'POST', signal: c.signal, headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message: d.message, to: d.to, key: S.key }),
    });
    if (!r.ok) throw new Error(`draw_${r.status}`);
    const j = await r.json();
    const art = cleanArt(j.art);
    if (!art || art.shapes.length < 8) throw new Error('thin_art');
    return art;
  } catch (e) {
    console.warn('AI 그림 대신 기본 조합 그림을 씁니다:', e.message);
    return fallback();
  } finally { clearTimeout(t); }
}

function viewWrite() {
  MK.token++;
  const d = S.draft;
  app.innerHTML = `
  <section class="write">
    ${S.replyTo ? `<div class="reply-banner">✉️ <b>${esc(S.replyTo.name)}</b>${/님$/.test(S.replyTo.name) ? '' : '님'}께 보내는 답장이에요 · <button class="linkbtn" id="cancel-reply">답장 취소</button></div>` : ''}
    <header class="write-head">
      <div class="eyebrow">SEASON'S GREETINGS · 2026</div>
      <h1 class="title">올해 고마웠던 사람에게<br class="br-wide"> 엽서 한 장 보내기</h1>
      <p class="lead">마음을 적고 나면, 글을 읽고 어울리는 그림을 그려서 엽서로 만들어 드려요.</p>
    </header>
    <div class="form">
      <div class="field">
        <label for="f-to">받는 사람</label>
        <input class="input" id="f-to" maxlength="30" placeholder="예) 김민수 교수님" value="${esc(d.to)}" autocomplete="off" />
      </div>
      <div class="field">
        <div class="row between"><label for="f-msg">하고 싶은 말</label><span class="counter" id="count"></span></div>
        <textarea class="textarea font-${d.font}" id="f-msg" maxlength="${MAX_MSG}" placeholder="함께한 일, 고마웠던 순간, 새해에 바라는 것들을 편하게 적어 보세요.">${esc(d.message)}</textarea>
        <p class="hint">강아지, 커피, 바다, 귤처럼 글에 나온 것들이 엽서 그림이 돼요.</p>
      </div>
      <div class="field">
        <label for="f-from">보내는 사람</label>
        <input class="input" id="f-from" maxlength="30" placeholder="내 이름 또는 별명" value="${esc(d.from)}" autocomplete="off" />
      </div>
      <div class="field deco">
        <div>
          <span class="label">종이</span>
          <div class="swatches">${Object.entries(PAPERS).map(([k, v]) => `<button type="button" class="swatch" data-paper="${k}" style="background:${v}" title="${PAPER_NAMES[k]}" aria-label="${PAPER_NAMES[k]}" aria-pressed="${d.paper === k}"></button>`).join('')}</div>
        </div>
        <div>
          <span class="label">글씨체</span>
          <div class="fontopts">${Object.entries(FONTS).map(([k, v]) => `<button type="button" class="fontopt font-${k}" data-font="${k}" aria-pressed="${d.font === k}">${v}</button>`).join('')}</div>
        </div>
      </div>
      <div class="send-row">
        <button type="button" class="btn primary big" id="make">엽서 만들기</button>
        <button type="button" class="linkbtn" id="reset">새로 쓰기</button>
      </div>
    </div>
  </section>`;

  const count = () => { $('#count').textContent = `${d.message.length} / ${MAX_MSG}`; };
  const changed = () => { d.art = null; d.artFor = ''; saveDraft(); };
  $('#f-to').addEventListener('input', (e) => { d.to = e.target.value; changed(); });
  $('#f-msg').addEventListener('input', (e) => { d.message = e.target.value; count(); changed(); });
  $('#f-from').addEventListener('input', (e) => { d.from = e.target.value; store.set('yp_from', d.from); saveDraft(); });
  $$('[data-paper]').forEach((b) => b.addEventListener('click', () => {
    d.paper = b.dataset.paper; saveDraft();
    $$('[data-paper]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  }));
  $$('[data-font]').forEach((b) => b.addEventListener('click', () => {
    d.font = b.dataset.font; saveDraft();
    $$('[data-font]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $('#f-msg').className = `textarea font-${d.font}`;
  }));
  $('#reset').addEventListener('click', () => {
    if ((d.message || d.to) && !confirm('쓰던 엽서를 지우고 새로 쓸까요?')) return;
    S.draft = blankDraft(); S.replyTo = null; store.set('yp_reply', null); saveDraft(); viewWrite();
  });
  $('#cancel-reply')?.addEventListener('click', () => { S.replyTo = null; store.set('yp_reply', null); viewWrite(); });
  $('#make').addEventListener('click', () => {
    if (!d.to.trim()) { toast('받는 사람을 적어 주세요'); $('#f-to').focus(); return; }
    if (!d.message.trim()) { toast('하고 싶은 말을 적어 주세요'); $('#f-msg').focus(); return; }
    if (!d.from.trim()) { toast('보내는 사람 이름을 적어 주세요'); $('#f-from').focus(); return; }
    location.hash = '#/make';
  });
  count();
}

// 2) 종이에 글이 써지고, 그림이 그려지는 장면
async function viewMake() {
  const d = S.draft;
  if (!d.to.trim() || !d.message.trim() || !d.from.trim()) { location.hash = '#/write'; return; }
  const token = ++MK.token;
  // 그림은 글씨를 쓰는 동안 미리 요청해 둬요 (Gemini 무료 등급 → 안 되면 부품 조합 그림)
  const artFor = `${d.to}\n${d.message}`;
  const artPromise = d.art && d.artFor === artFor ? Promise.resolve(d.art) : requestArt(d);
  const card = draftToCard(d);
  const blank = { ...card, message: ' ', art: { title: '', bg: 'cream', shapes: [] } };
  app.innerHTML = `<section class="scene make">
    <p class="scene-note" id="mk-note">엽서에 마음을 옮겨 적고 있어요</p>
    <div class="mk-pair">
      ${frontHTML(blank, { cls: 'mk-front' })}
      ${backHTML(blank, { cls: 'mk-back' })}
    </div>
    <div class="view-actions" id="mk-actions" style="visibility:hidden">
      <a class="btn ghost" href="#/write">고쳐 쓰기</a>
      <button class="btn primary big" id="wrap">봉투에 넣기</button>
    </div>
  </section>`;
  const front = $('.mk-front'); const back = $('.mk-back');
  $('.greet', front).parentElement.classList.add('hide-side');
  $('.art', front).innerHTML = '';
  const [gEn, gKo] = greeting(card.message);
  $('.greet', front).innerHTML = greetHTML(gEn);
  $('.greet-ko', front).textContent = gKo;
  $('.cap', front).textContent = '';
  $('.stamp-in', back).firstElementChild.outerHTML = '<svg viewBox="0 0 320 240"></svg>';
  const msgEl = $('.msg', back); const toEl = $('.back .to', back); const fromEl = $('.back .from', back);
  toEl.textContent = ''; fromEl.textContent = ''; msgEl.textContent = ''; msgEl.classList.remove('empty');
  $('.l-to', back).textContent = ''; $('.l-from', back).textContent = '';

  // 글씨 쓰기
  const typeInto = async (el, text, per) => {
    const caret = '<span class="caret"></span>';
    for (let i = 1; i <= text.length; i++) {
      if (!alive(token)) return;
      el.innerHTML = esc(text.slice(0, i)) + caret;
      const ch = text[i - 1];
      await wait(ch === '\n' ? per * 6 : /[.,!?]/.test(ch) ? per * 4 : per);
    }
    el.innerHTML = esc(text);
  };
  await wait(500);
  if (innerWidth < 900) back.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const per = Math.max(14, Math.min(55, 4200 / Math.max(1, card.message.length)));
  await typeInto(toEl, `To. ${card.to}`, 60);
  await wait(250);
  await typeInto(msgEl, card.message, per);
  await wait(250);
  await typeInto(fromEl, `From. ${card.from}`, 60);
  if (!alive(token)) return;
  await typeInto($('.l-to', back), card.to, 45);
  await typeInto($('.l-from', back), card.from, 45);

  // 그림 그리기
  $('#mk-note').textContent = '글을 읽고 어떤 그림을 그릴지 생각하고 있어요';
  const got = await artPromise;
  if (!alive(token)) return;
  d.art = got; d.artFor = artFor; saveDraft();
  card.art = got;
  $('#mk-note').textContent = '글을 읽고 그림을 그리고 있어요';
  if (innerWidth < 900) front.scrollIntoView({ behavior: 'smooth', block: 'center' });
  await wait(500);
  const art = card.art;
  const live = createLiveArt();
  live.setBg(art.bg);
  const box = $('.art', front);
  box.innerHTML = '';
  box.append(live.svg);
  const per2 = Math.max(1, Math.ceil(art.shapes.length / 110));
  for (let i = 0; i < art.shapes.length; i += per2) {
    if (!alive(token)) return;
    art.shapes.slice(i, i + per2).forEach((sh) => live.add(sh));
    await wait(42);
  }
  await wait(700);
  if (!alive(token)) return;
  $('.cap', front).textContent = capText(card);
  $('.hide-side', front)?.classList.remove('hide-side');
  $('.stamp-in', back).firstElementChild.outerHTML = renderCardArt(card);
  back.querySelector('.postmark')?.classList.add('stamped');
  await wait(900);
  if (!alive(token)) return;
  $('#mk-note').innerHTML = `<b>${esc(card.to)}</b>${/님$/.test(card.to) ? '' : '님'}께 보낼 엽서가 완성됐어요`;
  $('#mk-actions').style.visibility = 'visible';
  $('#wrap').addEventListener('click', () => wrapCard(card));
}

// 3) 봉투에 넣고 밀봉하기
async function wrapCard(card) {
  const token = ++MK.token;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  app.innerHTML = `<section class="scene">
    <p class="scene-note">봉투에 넣고 있어요</p>
    <div class="open-stage flap-open peek-up unsealed" id="os">
      <div class="peek">${frontHTML(card)}</div>
      <div class="envelope-body"><div class="envelope"></div></div>
      <div class="flap" style="z-index:0"></div>
      <div class="seal">L</div>
    </div>
  </section>`;
  const os = $('#os');
  await wait(1100); if (!alive(token)) return;
  os.classList.remove('peek-up');
  await wait(900); if (!alive(token)) return;
  $('.flap', os).style.zIndex = 3;
  os.classList.remove('flap-open');
  await wait(800); if (!alive(token)) return;
  os.classList.remove('unsealed');
  os.classList.add('sealing');
  await wait(1100); if (!alive(token)) return;
  app.innerHTML = `<section class="scene">
    <p class="scene-note">포장이 끝났어요. 우체통에 넣을까요?</p>
    <div class="wrapped">${envelopeHTML(card)}</div>
    <div class="view-actions">
      <button class="btn ghost" id="unwrap">다시 열어 보기</button>
      <button class="btn primary big" id="post">우체통에 넣기</button>
    </div>
  </section>`;
  $('#unwrap').addEventListener('click', () => { location.hash = '#/make'; viewMake(); });
  $('#post').addEventListener('click', () => postCard(card));
}

// 4) 우체통에 넣기 → 링크
async function postCard(card) {
  const btn = $('#post');
  btn.disabled = true; btn.textContent = '보내는 중…';
  let link;
  try {
    ({ link } = await api.send({ ...card, createdAt: undefined }));
  } catch (e) {
    toast(e.status === 413 ? '엽서가 너무 커요. 내용을 조금 줄여 주세요' : '엽서를 부치지 못했어요. 다시 시도해 주세요');
    btn.disabled = false; btn.textContent = '우체통에 넣기';
    return;
  }
  const token = ++MK.token;
  const d = S.draft;
  S.draft = { ...blankDraft(), paper: d.paper, font: d.font };
  S.replyTo = null; store.set('yp_reply', null); saveDraft();
  app.innerHTML = `<section class="scene">
    <p class="scene-note">우체통에 넣는 중</p>
    <div class="postbox posting">
      ${postboxSVG()}
      <div class="drop"><div class="drop-letter">${envelopeHTML(card)}</div></div>
    </div>
  </section>`;
  await wait(2300);
  if (!alive(token)) return;
  showSentModal(card, link);
}

function showSentModal(card, link) {
  const m = $('#modal');
  m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sent-t">
    <div class="eyebrow">POSTED</div>
    <h2 id="sent-t">엽서가 우체통에 들어갔어요</h2>
    <p>이 링크를 <b>${esc(card.to)}</b>${/님$/.test(card.to) ? '' : '님'}께 보내 주세요. 링크를 열면 우체통에서 편지가 나와요.</p>
    <div class="linkrow"><input class="input" id="sent-link" readonly value="${esc(link)}" /><button class="btn small" id="copy">링크 복사</button></div>
    <div class="acts">
      ${navigator.share ? '<button class="btn green" id="share">공유하기</button>' : ''}
      <button class="btn" id="again">한 장 더 쓰기</button>
      <button class="btn ghost" id="tobox">내 우체통</button>
    </div>
  </div>`;
  m.hidden = false;
  const close = () => { m.hidden = true; m.innerHTML = ''; };
  $('#copy').addEventListener('click', async () => { if (await copyText(link)) toast('링크를 복사했어요'); });
  $('#sent-link').addEventListener('focus', (e) => e.target.select());
  $('#share')?.addEventListener('click', () => {
    navigator.share({ title: '편지가 도착했어요 ✉️', text: `${card.from}님이 보낸 연말 엽서예요`, url: link }).catch(() => {});
  });
  $('#again').addEventListener('click', () => { close(); location.hash = '#/write'; });
  $('#tobox').addEventListener('click', () => { close(); location.hash = '#/box?tab=sent'; });
}

/* ==========================================================
   2) 받은 편지: 우체통 → 봉투 → 엽서
   ========================================================== */
function showPostcard(card, { isMine = false } = {}) {
  const actions = isMine
    ? '<a class="btn" href="#/box?tab=sent">보낸 엽서 모아보기</a><a class="btn ghost" href="#/write">새 엽서 쓰기</a>'
    : '<button class="btn primary" id="reply">↩ 답장 쓰기</button><a class="btn" href="#/box">내 우체통</a><a class="btn ghost" href="#/write">나도 엽서 보내기</a>';
  const note = isMine
    ? `내가 <b>${esc(card.to)}</b>${/님$/.test(card.to) ? '' : '님'}께 보낸 엽서${S.server ? (card.openedAt ? ' · 상대가 읽었어요' : ' · 아직 안 읽었어요') : ''}`
    : `<b>${esc(card.from)}</b>${/님$/.test(card.from) ? '' : '님'}이 ${fmtDate(dateOf(card))}에 보낸 엽서`;
  app.innerHTML = `<section class="scene">
    <p class="view-note">${note}</p>
    <div class="pc-pair">${frontHTML(card, { animate: true, cls: 'reveal' })}${backHTML(card, { cls: 'reveal d2' })}</div>
    <div class="view-actions">${actions}</div>
  </section>`;
  $('#reply')?.addEventListener('click', () => {
    S.replyTo = { id: card.id, name: card.from };
    store.set('yp_reply', S.replyTo);
    S.draft = { ...blankDraft(), to: card.from, paper: card.paper || 'cream' };
    saveDraft();
    location.hash = '#/write';
  });
  markSeen(card.id);
  refreshBadge();
}

function openEnvelope(card, opts) {
  app.innerHTML = `<section class="scene">
    <p class="scene-note"><b>${esc(card.from)}</b>${/님$/.test(card.from) ? '' : '님'}이 보낸 편지예요</p>
    <div class="open-stage" id="os" role="button" tabindex="0" aria-label="봉투 열기">
      <div class="peek"></div>
      <div class="envelope-body"><div class="envelope"></div></div>
      <div class="flap"></div>
      <div class="seal">L</div>
    </div>
    <div class="tap">봉투를 눌러 열어 보세요</div>
  </section>`;
  const os = $('#os');
  let done = false;
  const go = () => {
    if (done) return; done = true;
    os.classList.add('flap-open', 'peek-up', 'unsealed');
    $('.tap').style.visibility = 'hidden';
    setTimeout(() => { $('.flap', os).style.zIndex = 0; }, 350);
    setTimeout(() => showPostcard(card, opts), 1400);
  };
  os.addEventListener('click', go);
  os.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
}

function showPostbox(card, opts) {
  app.innerHTML = `<section class="scene">
    <p class="scene-note"><b>${esc(card.to)}</b>${/님$/.test(card.to) ? '' : '님'}, 우체통에 편지가 도착했어요</p>
    <div class="postbox" id="pb">
      ${postboxSVG()}
      <div class="slot"><div class="letter" id="letter" role="button" tabindex="0" aria-label="편지 꺼내기">${envelopeHTML(card)}</div></div>
    </div>
    <div class="tap" id="tap" style="visibility:hidden">편지를 눌러 꺼내 보세요</div>
  </section>`;
  const letter = $('#letter');
  letter.addEventListener('animationend', (e) => {
    if (e.animationName === 'slide-out') { letter.classList.add('wiggle'); $('#tap').style.visibility = 'visible'; }
  });
  let done = false;
  const pull = () => {
    if (done) return; done = true;
    letter.classList.remove('wiggle');
    letter.classList.add('pull');
    $('#pb').classList.add('away');
    $('#tap').style.visibility = 'hidden';
    setTimeout(() => openEnvelope(card, opts), 700);
  };
  letter.addEventListener('click', pull);
  letter.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pull(); } });
}

function showCard(card, { isMine = false } = {}) {
  if (isMine || S.seen.has(card.id)) showPostcard(card, { isMine });
  else showPostbox(card, { isMine });
}

const errorBox = (msg) => `<div class="empty-box">${renderIll('moon')}<p>${msg}</p><a class="btn" href="#/write">엽서 쓰러 가기</a></div>`;

async function viewCard(id) {
  app.innerHTML = '<div class="loading">우체부가 편지를 가져오는 중…</div>';
  if (!S.server) { app.innerHTML = errorBox('지금은 우체국 서버에 연결되지 않아 이 편지를 열 수 없어요.<br/>잠시 후 다시 열어 주세요.'); return; }
  try {
    const { card, isMine } = await api.open(id);
    showCard(card, { isMine });
  } catch (e) {
    app.innerHTML = errorBox(e.status === 404 ? '편지를 찾을 수 없어요. 링크를 다시 확인해 주세요.' : '편지를 여는 중에 문제가 생겼어요. 잠시 후 다시 시도해 주세요.');
  }
}

function viewLinkCard(data) {
  let card;
  try {
    card = b64dec(data);
    if (!card || typeof card.message !== 'string' || !card.id) throw new Error('bad');
    card.theme = THEME_IDS.includes(card.theme) ? card.theme : 'snowman';
    card.art = cleanArt(card.art);
  } catch {
    app.innerHTML = errorBox('편지 링크가 잘렸거나 잘못되었어요.');
    return;
  }
  const mine = store.get('yp_local_sent', []).some((c) => c.id === card.id);
  if (!mine) {
    const recv = store.get('yp_local_recv', []);
    if (!recv.some((c) => c.id === card.id)) {
      recv.unshift({ ...card, receivedAt: new Date().toISOString() });
      store.set('yp_local_recv', recv);
    }
  }
  showCard(card, { isMine: mine });
}

function viewLocalStored(box, id) {
  const card = store.get(box === 'sent' ? 'yp_local_sent' : 'yp_local_recv', []).find((c) => c.id === id);
  if (!card) { location.hash = '#/box'; return; }
  showCard(card, { isMine: box === 'sent' });
}

/* ==========================================================
   3) 내 우체통
   ========================================================== */
async function viewBox(params) {
  const tab = params.get('tab') === 'sent' ? 'sent' : 'received';
  app.innerHTML = '<div class="loading">우체통을 여는 중…</div>';
  let data;
  try { data = await api.mailbox(); } catch {
    app.innerHTML = errorBox('우체통을 열지 못했어요. 잠시 후 다시 시도해 주세요.');
    return;
  }
  const { sent = [], received = [] } = data;
  const list = tab === 'sent' ? sent : received;
  const link = (c) => (S.server ? `#/c/${c.id}` : `#/l/${tab === 'sent' ? 'sent' : 'recv'}/${c.id}`);
  const meta = (c) => (tab === 'sent'
    ? `<span class="who">To. ${esc(c.to)}</span>${S.server ? (c.opened ? '<span class="read">읽음 ✓</span>' : '<span class="unread">아직 안 읽음</span>') : ''}`
    : `<span class="who">From. ${esc(c.from)}</span><span>${fmtDate(dateOf(c))}</span>`);
  const cards = list.map((c) => `<div class="mini">
      ${tab === 'received' && !S.seen.has(c.id) ? '<span class="new-dot">새 편지</span>' : ''}
      <button class="rm" data-rm="${esc(c.id)}" aria-label="우체통에서 빼기">✕</button>
      <a href="${link(c)}">${frontHTML(c)}<div class="mini-msg">${esc(c.message)}</div></a>
      <div class="mini-meta">${meta(c)}</div>
    </div>`).join('');
  const empty = tab === 'sent'
    ? `<div class="empty-box">${renderIll('birds')}<p>아직 보낸 엽서가 없어요.</p><a class="btn primary" href="#/write">첫 엽서 쓰기</a></div>`
    : `<div class="empty-box">${renderIll('snowman')}<p>아직 받은 편지가 없어요.<br/>먼저 보내 보면 답장이 올지도 몰라요!</p><a class="btn primary" href="#/write">엽서 쓰기</a></div>`;
  const keyBox = S.server
    ? `<div class="keybox">
        <h3>🔑 내 우체통 열쇠</h3>
        <p>다른 기기(휴대폰 ↔ 노트북)에서 같은 우체통을 보려면 이 열쇠를 넣어 주세요. 비밀번호처럼 나만 알고 있어야 해요.</p>
        <div class="row"><span class="keyval" id="keyval">${'•'.repeat(12)}</span>
          <button class="btn small" id="showkey">보기</button><button class="btn small" id="copykey">복사</button></div>
        <div class="row" style="margin-top:12px">
          <input class="input" id="otherkey" placeholder="다른 기기에서 복사한 열쇠 붙여넣기" style="flex:1;min-width:200px;font-size:15px" />
          <button class="btn small" id="usekey">이 열쇠로 열기</button></div>
      </div>`
    : `<div class="keybox"><h3>💡 지금은 ‘이 기기 전용’ 모드예요</h3>
        <p>우체국 서버(Netlify Functions)에 연결되지 않아서, 엽서 내용을 링크 안에 담아 보내고 우체통은 이 브라우저에만 저장돼요. 함수와 함께 배포하면 자동으로 서버 모드로 바뀌어요.</p></div>`;

  app.innerHTML = `<section>
    <div class="box-head">
      <div><div class="eyebrow">MY POSTBOX</div><h1 class="hand-title">내 우체통</h1><p class="lead">주고받은 엽서들이 여기 모여요.</p></div>
      <a class="btn primary" href="#/write">✉️ 엽서 쓰기</a>
    </div>
    <div class="tabs" role="tablist">
      <button class="tab" role="tab" aria-selected="${tab === 'received'}" data-tab="received">받은 편지 ${received.length}</button>
      <button class="tab" role="tab" aria-selected="${tab === 'sent'}" data-tab="sent">보낸 편지 ${sent.length}</button>
    </div>
    ${list.length ? `<div class="grid-cards">${cards}</div>` : empty}
    ${keyBox}
  </section>`;

  $$('[data-tab]').forEach((b) => b.addEventListener('click', () => { location.hash = `#/box?tab=${b.dataset.tab}`; }));
  $$('[data-rm]').forEach((b) => b.addEventListener('click', async (e) => {
    e.preventDefault();
    if (!confirm('이 엽서를 우체통에서 뺄까요?\n(링크가 있으면 엽서는 계속 볼 수 있어요)')) return;
    try { await api.remove(tab, b.dataset.rm); viewBox(params); } catch { toast('지우지 못했어요'); }
  }));
  $('#showkey')?.addEventListener('click', () => { $('#keyval').textContent = S.key; });
  $('#copykey')?.addEventListener('click', async () => { if (await copyText(S.key)) toast('열쇠를 복사했어요'); });
  $('#usekey')?.addEventListener('click', () => {
    const k = $('#otherkey').value.trim();
    if (!/^[A-Za-z0-9]{16,48}$/.test(k)) { toast('열쇠 모양이 올바르지 않아요'); return; }
    if (!confirm('이 기기의 우체통을 입력한 열쇠의 우체통으로 바꿀까요?\n지금 열쇠는 따로 복사해 두세요.')) return;
    S.key = k; store.set('yp_key', k); toast('우체통을 바꿨어요'); viewBox(params);
  });
  setBadge(received.filter((c) => !S.seen.has(c.id)).length);
}

/* ==========================================================
   라우팅 & 시작
   ========================================================== */
function setBadge(n) { const b = $('#nav-badge'); b.hidden = !n; b.textContent = n || ''; }
async function refreshBadge() {
  try { const { received = [] } = await api.mailbox(); setBadge(received.filter((c) => !S.seen.has(c.id)).length); } catch { /* 무시 */ }
}

function route() {
  const raw = location.hash.replace(/^#/, '') || '/write';
  const [path, qs] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  const params = new URLSearchParams(qs || '');
  const section = parts[0] === 'box' ? 'box' : (parts[0] === 'write' || !parts[0] ? 'write' : '');
  $$('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === section));
  $('#modal').hidden = true;
  app.classList.toggle('stage', ['c', 'v', 'l', 'make'].includes(parts[0]));
  MK.token++;
  switch (parts[0]) {
    case 'box': viewBox(params); break;
    case 'make': viewMake(); break;
    case 'c': viewCard(parts[1]); break;
    case 'v': viewLinkCard(parts.slice(1).join('/')); break;
    case 'l': viewLocalStored(parts[1], parts[2]); break;
    default: viewWrite();
  }
  window.scrollTo(0, 0);
}

(async function start() {
  installDefs();
  $('#logo-icon').innerHTML = mailboxIcon();
  app.innerHTML = '<div class="loading">우체국 문을 여는 중…</div>';
  if (location.protocol !== 'file:') {
    const health = await getJSON('/api/health');
    S.server = !!(health && health.ok);
  }
  $('#mode-label').textContent = S.server ? '' : '이 기기 전용 모드';
  window.addEventListener('hashchange', route);
  route();
  refreshBadge();
})();
