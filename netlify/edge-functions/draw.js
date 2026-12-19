// 엽서 내용을 읽고 그림을 그리는 Edge Function (Google Gemini API 무료 등급)
//
// 필요한 환경 변수 (Netlify → Project configuration → Environment variables)
//   GEMINI_API_KEY   (필수) Google AI Studio에서 발급. 결제 계정을 연결하지 않은 프로젝트의 키를 쓰면 요금이 나가지 않아요.
//   GEMINI_MODEL     (선택) 쓸 모델을 고정하고 싶을 때. 비워 두면 이 키로 쓸 수 있는 모델 중 가볍고 빠른 것을 자동으로 골라요.
//
// 무료 한도를 넘거나 오류가 나면 브라우저가 자동으로 '부품 조합 그림'으로 대신 그려요.

const SYSTEM = `You illustrate vintage greeting postcards (1950s–60s printed Christmas / New Year cards: confident simple line art, flat limited ink colors, warm and a little playful, like screen-printed or paper-cut illustrations).

Read the whole message the sender wrote (it is in Korean) and draw ONE scene for the front of the postcard that clearly shows what THIS message is about: the specific people, pets, places, activities, food, memories and wishes it mentions (e.g. a shared trip, a lab, a family dinner, a concert, a pet's name, Korean winter things like 붕어빵, 귤, 떡국, 눈사람, 호떡). Combine them into one charming, readable composition. If the message is abstract, pick the cozy seasonal motif that best fits its mood and the relationship to the recipient. The main subject must be large, centered and recognizable.

Return ONLY a JSON object:
{"title":"<짧은 한국어 그림 제목, 2~8 단어>","bg":"<cream|navy|green|red|sky|mustard>","shapes":[ ...40 to 80 detailed shapes (never fewer than 40), painted in order from back to front... ]}

Shape objects:
{"t":"path","d":"M40 200 Q160 170 280 200","s":"ink","w":2.5}
{"t":"path","d":"M120 120 L160 60 L200 120 Z","s":"ink","f":"green","w":2.4}
{"t":"circle","cx":160,"cy":90,"r":24,"s":"ink","f":"cream","w":2.4}
{"t":"ellipse","cx":160,"cy":200,"rx":60,"ry":12,"f":"red","fs":"hatch"}
{"t":"rect","x":100,"y":140,"width":120,"height":60,"rx":4,"s":"red","f":"cream","w":2.6}

Rules:
- Canvas is 320 wide × 240 tall, y grows downward. Keep everything inside with ~14px margin.
- Colors (only these names): ink, red, green, navy, blue, sky, yellow, orange, pink, brown, gray, purple, cream.
- "s" = outline color, "f" = fill color, "w" = outline width 1–6, "fs":"hatch" = crayon-hatched fill (default is flat solid). Mix flat fills, hatched fills and line-only strokes like a vintage print. Use 3–5 colors.
- With a dark bg (navy, green, red) draw cream / sky / yellow shapes with cream outlines, like paper-cut on colored paper. cream bg = plain paper.
- Path commands: M L H V C S Q T A Z with numbers only. Keep each path under ~300 characters; prefer several small shapes.
- People and animals: simple rounded bodies, dot eyes, tiny smiles, rosy cheeks. Draw people with clothes, hair and a scarf or hat.
- Never draw letters, words or numbers. Never draw logos or known copyrighted characters.`;

const CATS = { prof: '교수님/선생님', family: '가족', friend: '친구', colleague: '지인/동료' };
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

function extractJSON(text) {
  const a = text.indexOf('{'); const b = text.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(text.slice(a, b + 1)); } catch { return null; }
}

async function ask(model, key, user) {
  const isGemma = model.startsWith('gemma');
  const body = {
    contents: [{ role: 'user', parts: [{ text: isGemma ? `${SYSTEM}\n\n---\n${user}` : user }] }],
    generationConfig: { temperature: 0.9, maxOutputTokens: 12000, ...(isGemma ? {} : { responseMimeType: 'application/json' }) },
    ...(isGemma ? {} : { systemInstruction: { parts: [{ text: SYSTEM }] } }),
  };
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body),
  });
  if (!r.ok) { const t = await r.text().catch(() => ''); return { error: r.status, detail: t.slice(0, 300) }; }
  const data = await r.json();
  const text = (data.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
  const art = extractJSON(text);
  return art && Array.isArray(art.shapes) ? { art } : { error: 'bad_output' };
}

// 이 키로 쓸 수 있는 모델 목록에서 그림에 맞는 순서로 고르기 (모델 이름이 바뀌어도 동작하도록)
let cachedModels = null;
async function pickModels(key) {
  const fixed = Netlify.env.get('GEMINI_MODEL');
  if (fixed) return [fixed];
  if (cachedModels) return cachedModels;
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': key } });
    const j = await r.json();
    const names = (j.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map((m) => m.name.replace(/^models\//, ''))
      .filter((n) => /^(gemini|gemma)/.test(n) && !/(image|tts|audio|live|embedding|vision|robotics|computer|native)/.test(n));
    const ver = (n) => { const m = n.match(/(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : 0; };
    const rank = (n) => (/flash-lite/.test(n) ? 0 : /flash/.test(n) ? 1 : /^gemma/.test(n) ? 2 : 3) + (/preview|exp/.test(n) ? 0.5 : 0);
    names.sort((a, b) => rank(a) - rank(b) || ver(b) - ver(a));
    cachedModels = names.slice(0, 4);
  } catch (e) { console.warn('model list failed', e); }
  if (!cachedModels || !cachedModels.length) cachedModels = ['gemini-flash-lite-latest', 'gemini-flash-latest'];
  return cachedModels;
}

export default async (req) => {
  const key = (Netlify.env.get('GEMINI_API_KEY') || '').trim();
  if (req.method === 'GET') return json({ ai: !!key });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (!key) return json({ error: 'no_api_key' }, 501);
  let b;
  try { b = await req.json(); } catch { return json({ error: 'bad_json' }, 400); }
  if (typeof b.key !== 'string' || !/^[A-Za-z0-9]{16,48}$/.test(b.key)) return json({ error: 'bad_key' }, 400);
  const message = typeof b.message === 'string' ? b.message.slice(0, 1000).trim() : '';
  const to = typeof b.to === 'string' ? b.to.slice(0, 30) : '';
  if (message.length < 2) return json({ error: 'too_short' }, 400);
  const user = `받는 사람: ${to || '(미정)'}${CATS[b.category] ? ` (${CATS[b.category]})` : ''}\n엽서 내용:\n${message}`;

  const models = await pickModels(key);
  let last = null;
  for (const m of models.slice(0, 3)) {
    try {
      const res = await ask(m, key, user);
      if (res.art && res.art.shapes.length >= 18) return json({ art: res.art, model: m }); if (res.art) { last = { art: res.art, model: m }; continue; }
      last = res;
      console.warn('draw fallback', m, res.error, res.detail || '');
    } catch (e) { last = { error: String(e) }; }
  }
  if (last && last.art) return json({ art: last.art, model: last.model }); return json({ error: 'unavailable', detail: last && last.error }, last && last.error === 429 ? 429 : 502);
};

export const config = { path: '/api/draw' };
