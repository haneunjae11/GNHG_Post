# 연말 우체국 ✉️

손그림 엽서를 쓰고, 링크로 주고받고, 내 우체통에 모아 보는 작은 사이트예요.

- **엽서 만들기 연출**: 다 쓰고 '엽서 만들기'를 누르면 종이에 글씨가 한 글자씩 써지고, 앞면 그림이 한 획씩 그려진 뒤 → 봉투에 넣어 밀봉 → 우체통에 넣으면 링크가 나와요
- **글을 읽고 그리는 그림 (무료)**: Google Gemini API 무료 등급으로 엽서 내용을 읽고 장면을 그려요. 키가 없거나 무료 한도를 넘으면 아래 '부품 조합 그림'으로 자동 전환돼요
- **부품 조합 그림 (예비용)**: 글에 나온 사람·동물·물건·장소·날씨·숫자·색을 읽고 손그림 부품을 조합해 엽서 앞면 장면을 그 자리에서 그려요. 한 획씩 그려지는 모습이 보여요
  - 예) "고양이 두 마리" → 고양이 2마리 / "바다 여행" → 바닷가 + 여행가방 / "교수님, 연구실" → 칠판 있는 연구실의 교수님과 나 / "붕어빵", "귤", "떡국", "치킨", "기타" 같은 것도 그려져요
  - 외부 AI나 유료 API를 전혀 쓰지 않아요. 전부 브라우저 안에서 계산돼서 **비용이 0원**이에요
- 빈티지 엽서 디자인: 앞면(그림 + Season's Greetings / Merry Christmas / Happy New Year 자동 선택), 뒷면(Post Card, 우표, 소인, 주소 줄)
- **받는 사람 화면**: 빨간 우체통 투입구에서 에어메일 봉투가 나오고 → 꺼내서 → 봉투를 열면 엽서가 나와요 (보낸 사람 본인에게는 바로 엽서가 보여요)
- 종이 색 5가지, 손글씨 글씨체 3가지
- 엽서를 부치면 링크가 생겨요 → 카톡으로 보내면 받은 사람은 봉투를 열어 보고, 엽서가 그 사람 우체통에 담겨요
- **내 우체통**: 받은 엽서 / 보낸 엽서 모아보기, 보낸 엽서의 읽음 표시, 받은 엽서에 바로 답장하기
- 회원가입이 없어요. 브라우저마다 ‘우체통 열쇠’가 자동으로 만들어지고, 열쇠를 복사해 넣으면 다른 기기에서도 같은 우체통을 볼 수 있어요

## 폴더 구성

```
public/                 ← 사이트 화면 (HTML/CSS/JS, 그림)
  js/composer.js        ← 글 → 장면 조립기 (인물·동물·물건·장소 부품과 키워드)
  js/illustrations.js   ← 손그림 렌더링, 크레용 필터, 우체통·소인, 기본 그림
  js/app.js             ← 화면 (엽서 쓰기 / 엽서 보기 / 내 우체통)
netlify/functions/api.mjs       ← 엽서 저장 API (Netlify Functions + Netlify Blobs)
netlify/edge-functions/draw.js  ← 글을 읽고 그림 그리기 (Gemini API 무료 등급)
netlify.toml
package.json
```

## 배포하기 (Netlify)

엽서를 서버에 저장하려면 **함수(Functions)까지 함께 배포**해야 해요. 둘 중 편한 방법을 쓰세요.

### 방법 A. GitHub 연결 (추천)
1. 이 폴더를 GitHub 저장소로 올려요.
2. Netlify → **Add new site → Import an existing project** → 저장소 선택
3. 설정은 `netlify.toml`이 알아서 채워요 (Build command 비워두기, Publish directory `public`).
4. Deploy! 이후 저장소에 push할 때마다 자동 배포돼요.

### 방법 B. Netlify CLI
```bash
npm install
npx netlify-cli login
npx netlify-cli deploy --prod
```
처음 실행하면 새 사이트를 만들지 물어봐요.

> Netlify Blobs는 별도 설정 없이 바로 써져요. 저장소 이름은 `cards`, `mailboxes` 두 개예요.

### 그림 AI 켜기 (Gemini 무료 등급, 비용 0원)
1. https://aistudio.google.com 에 구글 계정으로 들어가 **Get API key → Create API key**를 눌러요.
   - **결제(Billing)는 절대 연결하지 마세요.** 결제 계정이 없는 프로젝트는 요금이 청구되지 않고, 한도를 넘으면 요청이 거절될 뿐이에요.
2. Netlify → 앱 → **Project configuration → Environment variables → Add a variable**
   - Key: `GEMINI_API_KEY` / Value: 방금 복사한 키
3. **Deploys → Trigger deploy → Deploy project**로 다시 배포해요.

- 무료 한도(분당·하루 요청 수)는 모델마다 다르고 자주 바뀌어요. AI Studio의 **Usage / Rate limit** 화면에서 지금 한도를 볼 수 있어요. 하루 한도는 태평양 시간 자정(한국 시간 오후 4~5시)에 초기화돼요.
- 엽서 한 장 = 요청 1번이에요. 한도를 넘으면 그날은 부품 조합 그림으로 그려져요.
- 무료 등급에서는 보낸 내용이 Google 서비스 개선에 쓰일 수 있어요.
- 모델을 바꾸려면 `GEMINI_MODEL` 변수를 추가해요 (기본 `gemini-3.5-flash-lite`).

### 드래그 앤 드롭으로 `public` 폴더만 올리면?
그래도 동작은 해요. 다만 서버가 없으니 **‘이 기기 전용 모드’**로 바뀌어서
엽서 내용을 링크 안에 담아 보내고, 우체통은 각자 브라우저에만 저장돼요 (읽음 표시 없음).

## 로컬에서 미리 보기
```bash
npm install
npx netlify-cli dev
```
→ http://localhost:8888

## 바꿔 보고 싶은 것들
- **사이트 이름**: `public/index.html`의 `연말 우체국`
- **그림 부품·키워드 추가**: `public/js/composer.js`의 `KW`(키워드), `SUBJECTS`(인물·동물), `PROPS`(물건), `SETTINGS`(장소)
- **기본 그림 키워드 규칙**: `public/js/illustrations.js`의 `THEMES` 목록
- **제목 글꼴**: 균명조 (`public/fonts`, 이윤재 · 균 글꼴 라이선스, 웹 임베딩 허용)
- **카톡 미리보기 이미지**: `public/og.png` (1200×630). 카카오톡은 `og:image`에 전체 주소를 좋아하니, 배포 후 `index.html`의 `/og.png`를 `https://내사이트.netlify.app/og.png`처럼 바꾸면 더 잘 떠요.
