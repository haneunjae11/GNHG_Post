import {
  THEMES, THEME_IDS, themeName, detectTheme, detectSprinkle, renderIll, renderCardArt, cleanArt,
  createLiveArt, installDefs, mailboxIcon, postboxSVG, postmarkSVG,
} from './illustrations.js';
import { composeScene, sceneSignature } from './composer.js';

/* ==========================================================
   설정
   ========================================================== */
const PAPERS = { cream: '#f4ead3', ivory: '#faf4e4', kraft: '#e4cfa8', sky: '#e2e9e6', rose: '#f1dfd3' };
const PAPER_NAMES = { cream: '크림', ivory: '아이보리', kraft: '크라프트', sky: '하늘', rose: '장미' };
const FONTS = { pen: '나눔손글씨 펜', gaegu: '개구쟁이', melody: '하이멜로디' };
const CATS = { prof: '교수님·선생님', family: '가족', friend: '친구', colleague: '지인·동료', etc: '그 외' };
const MAX_MSG = 1000;
const AUTO_DRAW_PAUSE = 1200; // 글쓰기를 멈추고 이만큼 지나면 그림을 다시 그려요 (ms)

const TEMPLATES = {
  prof: [
    '교수님, 한 해 동안 정말 감사했습니다.\n수업과 연구실에서 배운 것들이 제게 큰 힘이 되었어요.\n따뜻한 연말 보내시고, 새해에도 늘 건강하세요.',
    '교수님 안녕하세요! 벌써 2026년의 끝이네요.\n부족한 저를 끝까지 지도해 주셔서 고맙습니다.\n2027년 새해 복 많이 받으세요.',
  ],
  family: [
    '엄마 아빠, 올 한 해도 고생 많았어요.\n말로는 잘 못 해도 늘 고마워하고 있어요.\n새해에도 우리 가족 모두 건강하자!',
    '우리 집 최고의 식구들에게.\n바빠서 자주 못 갔는데, 이번 연말엔 따뜻한 밥 한 끼 같이 먹어요.\n사랑해요.',
  ],
  friend: [
    '올해도 내 옆에 있어줘서 고마워 친구야!\n힘들 때마다 같이 웃어줘서 진짜 든든했어.\n내년에도 잘 부탁해 :)',
    '메리 크리스마스!\n올해 우리 진짜 고생 많았다.\n새해엔 같이 여행 가자!',
  ],
  colleague: [
    '올 한 해 함께해서 즐거웠습니다.\n덕분에 많이 배우고 힘을 얻었어요.\n따뜻한 연말 보내시고 새해 복 많이 받으세요!',
    '한 해 동안 수고 많으셨습니다.\n다음에 커피 한잔하면서 이야기 나눠요.\n건강하고 행복한 2027년 되세요.',
  ],
  etc: ['2026년의 마지막 엽서를 보내요.\n올해 고마웠던 마음을 꾹꾹 눌러 담았어요.\n새해에는 소원하는 일 모두 이루어지길!'],
};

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
  to: '', from: store.get('yp_from', ''), message: '', category: 'friend', hint: '',
  art: null, seed: 0, theme: 'snowman', themeLocked: false, paper: 'cream', font: 'pen',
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
   1) 엽서 쓰기 + AI 즉석 그림
   ========================================================== */
function draftCard() {
  const d = S.draft;
  const theme = d.themeLocked ? d.theme : detectTheme(`${d.to} ${d.message}`, d.category);
  return { ...d, art: d.themeLocked ? null : d.art, theme, sprinkle: detectSprinkle(d.message, theme) };
}

const AI = { token: 0, drawing: false, lastSig: '', timer: null };
const sceneInput = (d) => ({ text: d.message, to: d.to, category: d.category, hint: d.hint || '', seed: d.seed || 0 });
function stopDrawing() { AI.token++; AI.drawing = false; clearTimeout(AI.timer); }

function setArtStatus() {
  const el = $('#artstatus');
  if (!el) return;
  const c = draftCard();
  if (AI.drawing) {
    el.innerHTML = '<span class="pencil">✏️</span> 엽서를 읽고 그림을 그리는 중이에요…';
  } else if (c.art) {
    el.innerHTML = `그림 · <b>${esc(c.art.title || '나만의 그림')}</b> <button type="button" class="linkbtn" data-redraw>다르게 그리기</button>`;
  } else if (c.themeLocked) {
    el.innerHTML = `고른 그림 · <b>${themeName(c.theme)}</b> <button type="button" class="linkbtn" data-redraw>글에 맞춰 그리기</button>`;
  } else {
    el.innerHTML = '✍️ 글을 쓰다 잠깐 멈추면, 내용에 맞는 그림을 그려 드려요';
  }
  $$('[data-redraw]', el).forEach((b) => b.addEventListener('click', () => startDraw({ force: true, newSeed: !!c.art })));
}

function paintPreviewArt({ animate = false } = {}) {
  const box = $('#pv .front .art');
  if (!box) return;
  const c = draftCard();
  box.innerHTML = renderCardArt(c, { animate });
  $('#pv .front .cap').textContent = capText(c);
  const st = $('#pv .stamp-in');
  if (st) st.firstElementChild.outerHTML = renderCardArt(c);
}

function scheduleDraw() {
  clearTimeout(AI.timer);
  AI.timer = setTimeout(() => startDraw(), AUTO_DRAW_PAUSE);
}

// 글에서 장면을 조립하고, 한 획씩 그려 보여 줘요 (브라우저 안에서만 동작, 비용 없음)
function startDraw({ force = false, newSeed = false } = {}) {
  const d = S.draft;
  if (!$('#pv')) return;
  if (!force && d.themeLocked) return;
  const sig = sceneSignature(sceneInput(d));
  if (!force && d.art && sig === AI.lastSig) return;
  if (!force && !d.message.trim() && !d.to.trim()) return;
  if (newSeed) d.seed = (d.seed || 0) + 1;
  stopDrawing();
  const token = AI.token;
  AI.lastSig = sig;
  const art = cleanArt(composeScene(sceneInput(d)));
  if (!art) return;
  d.art = art; d.themeLocked = false; saveDraft();
  AI.drawing = true;
  setArtStatus();
  $$('.pick').forEach((b) => b.setAttribute('aria-pressed', 'false'));

  const box = $('#pv .front .art');
  const live = createLiveArt();
  live.setBg(art.bg);
  box.innerHTML = '';
  box.append(live.svg);
  $('#pv .front .cap').textContent = capText(d);
  let i = 0;
  const per = Math.max(1, Math.ceil(art.shapes.length / 90)); // 길어도 4초 안쪽
  const step = () => {
    if (token !== AI.token || !live.svg.isConnected) return;
    for (let k = 0; k < per && i < art.shapes.length; k++) live.add(art.shapes[i++]);
    if (i < art.shapes.length) { setTimeout(step, 38); return; }
    AI.drawing = false;
    const st = $('#pv .stamp-in');
    if (st) st.firstElementChild.outerHTML = renderCardArt(d);
    setArtStatus();
  };
  step();
}

function viewWrite() {
  const d = S.draft;
  app.innerHTML = `
  <section class="write">
    <div class="write-preview">
      <div id="pv" class="pc-pair"></div>
    </div>
    <div>
      ${S.replyTo ? `<div class="reply-banner">✉️ <b>${esc(S.replyTo.name)}</b>님께 답장을 쓰고 있어요 · <button class="linkbtn" id="cancel-reply">답장 취소</button></div>` : ''}
      <div class="eyebrow">SEASON'S GREETINGS · 2026</div>
      <h1 class="hand-title">올해 고마웠던 그 사람에게<br>엽서 한 장</h1>
      <p class="lead">쓰는 내용을 읽고 엽서 앞면에 그림을 그려 드려요. 나오는 사람·동물·물건·장소가 그대로 그림이 돼요.</p>
      <div class="form">
        <div class="field">
          <label for="f-to">받는 사람</label>
          <input class="input" id="f-to" maxlength="30" placeholder="예) 김민수 교수님" value="${esc(d.to)}" autocomplete="off" />
          <div class="chips" role="group" aria-label="받는 사람과의 관계">
            ${Object.entries(CATS).map(([k, v]) => `<button type="button" class="chip" data-cat="${k}" aria-pressed="${d.category === k}">${v}</button>`).join('')}
          </div>
        </div>
        <div class="field">
          <div class="row between"><label for="f-msg">하고 싶은 말</label>
            <button type="button" class="linkbtn" id="tpl">예시 문구 넣어보기</button></div>
          <textarea class="textarea" id="f-msg" maxlength="${MAX_MSG}" placeholder="함께했던 일, 고마웠던 순간, 새해에 바라는 것들을 적어 보세요.">${esc(d.message)}</textarea>
          <div class="row between"><span class="counter" id="count"></span><span class="counter">예) 강아지, 커피, 바다, 귤, 붕어빵, 기타, 여행…</span></div>
        </div>
        <div class="field">
          <label for="f-from">보내는 사람</label>
          <input class="input" id="f-from" maxlength="30" placeholder="내 이름 또는 별명" value="${esc(d.from)}" autocomplete="off" />
        </div>
        <div class="field">
          <span class="label">엽서 그림</span>
          <div class="artbox">
            <div class="art-status" id="artstatus" style="justify-content:flex-start;margin:0 0 10px"></div>
            <div class="row" id="hintrow">
              <input class="input" id="f-hint" maxlength="120" placeholder="넣고 싶은 것 (예: 고양이 두 마리, 바다, 붕어빵)" value="${esc(d.hint || '')}" />
              <button type="button" class="btn small" id="drawnow">그림에 넣기</button>
            </div>
            <div class="row" style="margin-top:10px">
              <button type="button" class="linkbtn" id="pick-toggle">기본 그림에서 고르기</button>
            </div>
            <div class="picker" id="picker" hidden></div>
          </div>
        </div>
        <div class="field">
          <span class="label">종이</span>
          <div class="swatches">${Object.entries(PAPERS).map(([k, v]) => `<button type="button" class="swatch" data-paper="${k}" style="background:${v}" title="${PAPER_NAMES[k]}" aria-label="${PAPER_NAMES[k]}" aria-pressed="${d.paper === k}"></button>`).join('')}</div>
        </div>
        <div class="field">
          <span class="label">글씨체</span>
          <div class="fontopts">${Object.entries(FONTS).map(([k, v]) => `<button type="button" class="fontopt font-${k}" data-font="${k}" aria-pressed="${d.font === k}">${v}</button>`).join('')}</div>
        </div>
        <div class="send-row">
          <button type="button" class="btn primary" id="send">✉️ 엽서 부치기</button>
          <button type="button" class="linkbtn" id="reset">새로 쓰기</button>
        </div>
      </div>
    </div>
  </section>`;

  const pv = $('#pv');
  const c0 = draftCard();
  pv.innerHTML = frontHTML(c0, { animate: true }) + backHTML(c0);
  let presetSig = `${c0.theme}|${c0.sprinkle}`;

  const update = () => {
    const c = draftCard();
    // 글자 (앞/뒷면)
    const [en, ko] = greeting(c.message);
    $('.greet', pv).innerHTML = greetHTML(en);
    $('.greet-ko', pv).textContent = ko;
    $('.from-box', pv).textContent = c.from || '…';
    $('.back .to', pv).textContent = `To. ${c.to}`;
    const m = $('.back .msg', pv);
    m.textContent = c.message || '여기에 마음을 적어 주세요…';
    m.classList.toggle('empty', !c.message);
    $('.back .from', pv).textContent = c.from ? `From. ${c.from}` : '';
    $('.l-to', pv).textContent = c.to;
    $('.l-from', pv).textContent = c.from;
    // 종이 / 글씨체
    $$('.pc', pv).forEach((el) => el.style.setProperty('--card', PAPERS[c.paper]));
    $$('.msg-col, .lines', pv).forEach((el) => { el.className = el.className.replace(/font-\w+/, `font-${c.font}`); });
    // 기본 그림 (AI 그림이 없을 때만)
    const sig = `${c.theme}|${c.sprinkle}`;
    if (!c.art && !AI.drawing && sig !== presetSig) { paintPreviewArt({ animate: true }); }
    presetSig = sig;
    $('#count').textContent = `${c.message.length} / ${MAX_MSG}`;
    $$('.pick').forEach((b) => b.setAttribute('aria-pressed', String(c.themeLocked && b.dataset.theme === c.theme)));
    setArtStatus();
    saveDraft();
  };
  let tm;
  const soon = () => { clearTimeout(tm); tm = setTimeout(update, 100); };

  $('#f-to').addEventListener('input', (e) => { d.to = e.target.value; soon(); scheduleDraw(); });
  $('#f-msg').addEventListener('input', (e) => { d.message = e.target.value; soon(); scheduleDraw(); });
  $('#f-from').addEventListener('input', (e) => { d.from = e.target.value; store.set('yp_from', d.from); soon(); });
  $('#f-hint').addEventListener('input', (e) => { d.hint = e.target.value; saveDraft(); scheduleDraw(); });
  $('#f-hint').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); startDraw({ force: true }); } });
  $('#drawnow').addEventListener('click', () => startDraw({ force: true }));
  $('#f-to').addEventListener('change', () => startDraw());
  $$('[data-cat]').forEach((b) => b.addEventListener('click', () => {
    d.category = b.dataset.cat;
    $$('[data-cat]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    update(); scheduleDraw();
  }));
  $$('[data-paper]').forEach((b) => b.addEventListener('click', () => {
    d.paper = b.dataset.paper;
    $$('[data-paper]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    update();
  }));
  $$('[data-font]').forEach((b) => b.addEventListener('click', () => {
    d.font = b.dataset.font;
    $$('[data-font]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    update();
  }));
  $('#tpl').addEventListener('click', () => {
    const list = TEMPLATES[d.category] || TEMPLATES.etc;
    if (d.message.trim() && !confirm('지금 쓴 내용 대신 예시 문구를 넣을까요?')) return;
    d.message = list[S.tplIdx % list.length];
    S.tplIdx++;
    $('#f-msg').value = d.message;
    update(); scheduleDraw();
  });
  $('#pick-toggle').addEventListener('click', () => {
    const pk = $('#picker');
    if (!pk.childElementCount) {
      pk.innerHTML = THEMES.map((t) => `<button type="button" class="pick" data-theme="${t.id}" aria-pressed="false">${renderIll(t.id)}<span>${t.name}</span></button>`).join('');
      $$('.pick', pk).forEach((b) => b.addEventListener('click', () => {
        stopDrawing();
        d.theme = b.dataset.theme; d.themeLocked = true; d.art = null;
        paintPreviewArt({ animate: true }); update();
      }));
    }
    pk.hidden = !pk.hidden;
    $('#pick-toggle').textContent = pk.hidden ? '기본 그림에서 고르기' : '기본 그림 닫기';
  });
  $('#reset').addEventListener('click', () => {
    if ((d.message || d.to) && !confirm('쓰던 엽서를 지우고 새로 쓸까요?')) return;
    stopDrawing(); AI.lastSig = '';
    S.draft = blankDraft(); S.replyTo = null; store.set('yp_reply', null); saveDraft(); viewWrite();
  });
  $('#cancel-reply')?.addEventListener('click', () => { S.replyTo = null; store.set('yp_reply', null); viewWrite(); });
  $('#send').addEventListener('click', sendCard);
  update();
  AI.lastSig = d.art ? sceneSignature(sceneInput(d)) : '';
  if (!d.art && !d.themeLocked) startDraw({ force: true });
}

async function sendCard() {
  const d = S.draft;
  if (!d.to.trim()) { toast('받는 사람을 적어 주세요'); $('#f-to').focus(); return; }
  if (!d.message.trim()) { toast('하고 싶은 말을 적어 주세요'); $('#f-msg').focus(); return; }
  if (!d.from.trim()) { toast('보내는 사람 이름을 적어 주세요'); $('#f-from').focus(); return; }
  clearTimeout(AI.timer);
  if (!d.themeLocked && sceneSignature(sceneInput(d)) !== AI.lastSig) startDraw();
  stopDrawing();
  const btn = $('#send');
  btn.disabled = true; btn.textContent = '부치는 중…';
  const c = draftCard();
  const card = {
    to: c.to.trim(), from: c.from.trim(), message: c.message.trim(), category: c.category,
    theme: c.theme, sprinkle: c.sprinkle, art: c.art || null, paper: c.paper, font: c.font,
    replyTo: S.replyTo ? S.replyTo.id : null,
  };
  try {
    const { link } = await api.send(card);
    S.draft = { ...blankDraft(), category: d.category, paper: d.paper, font: d.font };
    AI.lastSig = '';
    S.replyTo = null; store.set('yp_reply', null); saveDraft();
    showSentModal(card, link);
  } catch (e) {
    toast(e.status === 413 ? '엽서가 너무 커요. 그림을 다시 그려 주세요' : '엽서를 부치지 못했어요. 다시 시도해 주세요');
    btn.disabled = false; btn.textContent = '✉️ 엽서 부치기';
  }
}

function showSentModal(card, link) {
  const m = $('#modal');
  m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sent-t">
    <div class="thumb">${frontHTML(card)}</div>
    <h2 id="sent-t">우체통에 엽서를 넣었어요</h2>
    <p>이 링크를 <b>${esc(card.to)}</b>님께 카톡이나 문자로 보내 주세요.<br/>링크를 열면 우체통에서 편지가 나와요.</p>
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
  $('#again').addEventListener('click', () => { close(); viewWrite(); window.scrollTo(0, 0); });
  $('#tobox').addEventListener('click', () => { close(); location.hash = '#/box?tab=sent'; });
  m.onclick = (e) => { if (e.target === m) { close(); viewWrite(); } };
}

/* ==========================================================
   2) 받은 편지: 우체통 → 봉투 → 엽서
   ========================================================== */
function showPostcard(card, { isMine = false } = {}) {
  const actions = isMine
    ? '<a class="btn" href="#/box?tab=sent">보낸 엽서 모아보기</a><a class="btn ghost" href="#/write">새 엽서 쓰기</a>'
    : '<button class="btn primary" id="reply">↩ 답장 쓰기</button><a class="btn" href="#/box">내 우체통</a><a class="btn ghost" href="#/write">나도 엽서 보내기</a>';
  const note = isMine
    ? `내가 <b>${esc(card.to)}</b>님께 보낸 엽서${S.server ? (card.openedAt ? ' · 상대가 읽었어요' : ' · 아직 안 읽었어요') : ''}`
    : `<b>${esc(card.from)}</b>님이 ${fmtDate(dateOf(card))}에 보낸 엽서`;
  app.innerHTML = `<section class="scene">
    <p class="view-note">${note}</p>
    <div class="pc-pair">${frontHTML(card, { animate: true, cls: 'reveal' })}${backHTML(card, { cls: 'reveal d2' })}</div>
    <div class="view-actions">${actions}</div>
  </section>`;
  $('#reply')?.addEventListener('click', () => {
    S.replyTo = { id: card.id, name: card.from };
    store.set('yp_reply', S.replyTo);
    S.draft = { ...blankDraft(), to: card.from, category: card.category || 'friend', paper: card.paper || 'cream' };
    AI.lastSig = '';
    saveDraft();
    location.hash = '#/write';
  });
  markSeen(card.id);
  refreshBadge();
}

function openEnvelope(card, opts) {
  app.innerHTML = `<section class="scene">
    <p class="scene-note"><b>${esc(card.from)}</b>님이 보낸 편지예요</p>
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
    os.classList.add('opened');
    $('.tap').style.visibility = 'hidden';
    setTimeout(() => { $('.flap', os).style.zIndex = 0; }, 350);
    setTimeout(() => showPostcard(card, opts), 1400);
  };
  os.addEventListener('click', go);
  os.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
}

function showPostbox(card, opts) {
  app.innerHTML = `<section class="scene">
    <p class="scene-note"><b>${esc(card.to)}</b>님, 우체통에 편지가 도착했어요</p>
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
  app.classList.toggle('stage', ['c', 'v', 'l'].includes(parts[0]));
  if (parts[0] !== 'write' && parts[0]) stopDrawing();
  switch (parts[0]) {
    case 'box': viewBox(params); break;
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
