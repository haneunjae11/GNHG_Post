// 무료 그림 조립기
// 엽서 글에서 장소·인물·동물·물건·날씨·숫자·색을 읽어내고,
// 손그림 부품을 그 자리에서 배치해 한 장면을 만듭니다. (외부 API 없음, 비용 0원)
// 결과는 { title, bg, shapes } 형식이라 저장·전송·렌더링이 AI 그림과 똑같이 동작해요.

/* ---------------- 기본 도구 ---------------- */
let K = 'ink'; // 외곽선 색 (어두운 배경이면 cream)
let rnd = Math.random;
const r1 = (n) => Math.round(n * 10) / 10;
const P = (d, s, f, w = 2.4, fs) => ({ t: 'path', d, s, f, w, fs });
const C = (cx, cy, r, s, f, w = 2.2, fs) => ({ t: 'circle', cx, cy, r, s, f, w, fs });
const E = (cx, cy, rx, ry, s, f, w = 2.2, fs) => ({ t: 'ellipse', cx, cy, rx, ry, s, f, w, fs });
const R = (x, y, width, height, s, f, w = 2.2, fs, rx) => ({ t: 'rect', x, y, width, height, s, f, w, fs, rx });
const dot = (cx, cy, r, col = 'ink') => C(cx, cy, r, null, col, 1);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const jit = (n) => (rnd() - 0.5) * 2 * n;
function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
// 부품(로컬 좌표: 가운데 x=0, 바닥 y=0)을 캔버스에 놓기
const place = (shapes, x, y, s = 1, flip = false) => shapes.map((sh) => ({ ...sh, tr: [r1(x), r1(y), r1(s), flip ? 1 : 0] }));
function star(cx, cy, R1, r, n = 5) {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const a = ((-90 + (i * 180) / n) * Math.PI) / 180; const rr = i % 2 ? r : R1;
    d += `${i ? 'L' : 'M'}${r1(cx + rr * Math.cos(a))} ${r1(cy + rr * Math.sin(a))} `;
  }
  return d + 'Z';
}
const heartD = (cx, cy, s) => `M${cx} ${r1(cy + s * 0.9)} C${r1(cx - s * 1.6)} ${r1(cy - s * 0.2)} ${r1(cx - s * 0.6)} ${r1(cy - s * 1.3)} ${cx} ${r1(cy - s * 0.4)} C${r1(cx + s * 0.6)} ${r1(cy - s * 1.3)} ${r1(cx + s * 1.6)} ${r1(cy - s * 0.2)} ${cx} ${r1(cy + s * 0.9)} Z`;
const flakeD = (x, y, s) => `M${r1(x - s)} ${y} H${r1(x + s)} M${r1(x - s * 0.7)} ${r1(y - s * 0.7)} L${r1(x + s * 0.7)} ${r1(y + s * 0.7)} M${r1(x - s * 0.7)} ${r1(y + s * 0.7)} L${r1(x + s * 0.7)} ${r1(y - s * 0.7)}`;
function fluffD(cx, cy, rx, ry, n) {
  const pts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pts.push([r1(cx + rx * Math.cos(a)), r1(cy + ry * Math.sin(a))]); }
  let d = `M${pts[0][0]} ${pts[0][1]} `;
  for (let i = 1; i <= n; i++) { const [x, y] = pts[i % n]; const [px, py] = pts[i - 1]; const c = r1(Math.hypot(x - px, y - py) * 0.62); d += `A${c} ${c} 0 0 1 ${x} ${y} `; }
  return d + 'Z';
}

/* ---------------- 인물 / 동물 ---------------- */
const SUBJECTS = {
  person(o = {}) {
    const coat = o.coat || pick(['red', 'navy', 'green', 'yellow', 'blue', 'brown', 'purple']);
    const hair = o.hair || pick(['ink', 'brown', 'ink', 'yellow']);
    const style = o.style ?? Math.floor(rnd() * 4);
    const scarf = o.scarf || pick(['red', 'yellow', 'green', 'sky', 'pink']);
    const out = [
      P('M-8 -3 V-24 M8 -3 V-24', K, null, 3.4),
      E(-9, -2, 6, 3, K, 'ink', 1.4), E(9, -2, 6, 3, K, 'ink', 1.4),
      P('M-20 -20 Q-23 -50 -12 -58 H12 Q23 -50 20 -20 Z', K, coat, 2.4, 'hatch'),
      P('M-15 -52 Q-27 -42 -25 -28 M15 -52 Q27 -42 25 -28', K, null, 3),
      C(-25, -27, 3.4, K, 'cream', 1.6), C(25, -27, 3.4, K, 'cream', 1.6),
      dot(0, -44, 1.8, K), dot(0, -34, 1.8, K),
      P('M-12 -58 Q0 -52 12 -58 L12 -63 Q0 -57 -12 -63 Z', K, scarf, 1.8),
      P('M5 -58 L8 -44 L14 -46 L10 -59', K, scarf, 1.8),
      C(0, -77, 15, K, 'cream', 2.4),
    ];
    if (style === 1) out.push(P('M-15 -76 Q-17 -96 0 -94 Q17 -96 15 -76 L17 -60 Q11 -62 12 -74 Q0 -86 -12 -74 Q-11 -62 -17 -60 Z', K, hair, 2));
    else if (style === 3) out.push(P('M-16 -80 Q-16 -99 0 -99 Q16 -99 16 -80 Z', K, o.hat || pick(['red', 'green', 'navy', 'yellow']), 2, 'hatch'), P('M-16.5 -80 H16.5', K, null, 4), C(0, -101, 4.5, K, 'cream', 1.6));
    else {
      out.push(P('M-15 -78 Q-14 -95 0 -94 Q14 -95 15 -78 Q8 -86 0 -84 Q-8 -86 -15 -78 Z', K, hair, 2));
      if (style === 2) out.push(C(0, -97, 6, K, hair, 1.8));
    }
    out.push(dot(-5, -76, 1.8), dot(5, -76, 1.8), P('M-4 -70 Q0 -67 4 -70', 'ink', null, 1.6), C(-9.5, -71, 2.6, null, 'pink', 1), C(9.5, -71, 2.6, null, 'pink', 1));
    if (o.glasses) out.push(C(-5, -76, 4.6, 'ink', null, 1.2), C(5, -76, 4.6, 'ink', null, 1.2), P('M-0.5 -76 H0.5', 'ink', null, 1.2));
    if (o.cap) out.push(P('M-20 -92 L0 -101 L20 -92 L0 -84 Z', K, 'ink', 1.8), P('M-10 -89 V-84 Q0 -80 10 -84 V-89', K, 'ink', 1.6), P('M20 -92 V-80', 'yellow', null, 1.8), dot(20, -79, 2.2, 'yellow'));
    return out;
  },
  dog(o = {}) {
    const col = o.col || pick(['orange', 'yellow', 'orange']);
    return [
      P('M-24 -26 Q-34 -36 -31 -45', K, null, 3.2),
      P('M-18 -10 V0 M-8 -10 V0 M10 -10 V0 M20 -10 V0', K, null, 3.6),
      P('M-25 -15 Q-27 -33 -10 -33 H14 Q27 -33 27 -19 V-13 Q25 -8 16 -8 H-16 Q-25 -8 -25 -15 Z', K, col, 2.4, 'hatch'),
      E(27, -41, 13, 11, K, col, 2.4, 'hatch'),
      P('M19 -49 Q12 -38 16 -28 Q23 -34 23 -47 Z', K, 'brown', 1.8),
      dot(31, -43, 2.2), E(40, -40, 2.8, 2.2, null, 'ink', 1),
      P('M33 -34 Q37 -32 40 -35', 'ink', null, 1.4),
      P('M14 -33 Q19 -27 16 -20', 'red', null, 3.6),
    ];
  },
  cat(o = {}) {
    const col = o.col || pick(['yellow', 'gray', 'orange', 'cream']);
    return [
      P('M12 -2 Q30 -2 25 -20', K, null, 3),
      P('M-14 0 Q-19 -20 -8 -30 Q0 -34 8 -30 Q19 -20 14 0 Z', K, col, 2.4, 'hatch'),
      P('M-10 -44 L-9 -57 L-2 -48 M2 -48 L9 -57 L10 -44', K, col, 2),
      C(0, -39, 12, K, col, 2.4, 'hatch'),
      P('M-7 -40 Q-4.5 -37 -2 -40 M2 -40 Q4.5 -37 7 -40', 'ink', null, 1.5),
      P('M-1.5 -35 H1.5 L0 -33 Z', 'pink', 'pink', 1),
      P('M-6 -34 L-16 -36 M-6 -32 L-16 -30 M6 -34 L16 -36 M6 -32 L16 -30', 'ink', null, 0.9),
    ];
  },
  rabbit() {
    return [
      E(0, -14, 15, 14, K, 'cream', 2.4),
      C(-14, -9, 4.5, K, 'cream', 1.6),
      E(-5, -58, 3.8, 13, K, 'cream', 2), E(5, -58, 3.8, 13, K, 'cream', 2),
      E(-5, -58, 1.5, 9, null, 'pink', 1), E(5, -58, 1.5, 9, null, 'pink', 1),
      C(0, -36, 11, K, 'cream', 2.4),
      dot(-4, -37, 1.6), dot(4, -37, 1.6), E(0, -33, 1.8, 1.3, null, 'pink', 1),
      C(-7, -33, 2, null, 'pink', 1), C(7, -33, 2, null, 'pink', 1),
    ];
  },
  bear() {
    return [
      E(0, -18, 17, 18, K, 'brown', 2.4, 'hatch'),
      E(0, -16, 9, 10, K, 'yellow', 1.6),
      C(-11, -56, 5.5, K, 'brown', 2), C(11, -56, 5.5, K, 'brown', 2),
      C(0, -45, 14, K, 'brown', 2.4, 'hatch'),
      E(0, -40, 6.5, 5, K, 'cream', 1.6), dot(0, -42, 2),
      dot(-5.5, -48, 1.8), dot(5.5, -48, 1.8),
      P('M-15 -26 Q-22 -18 -18 -10 M15 -26 Q22 -18 18 -10', K, null, 3),
    ];
  },
  penguin() {
    return [
      E(0, -24, 15, 24, K, 'navy', 2.4),
      E(0, -20, 10, 17, null, 'cream', 1),
      C(0, -50, 11, K, 'navy', 2.2),
      E(0, -48, 7, 6, null, 'cream', 1),
      dot(-3, -50, 1.6), dot(3, -50, 1.6),
      P('M-3 -45 L0 -41 L3 -45 Z', 'orange', 'orange', 1.4),
      E(-6, -1, 5, 2.4, 'orange', 'orange', 1), E(6, -1, 5, 2.4, 'orange', 'orange', 1),
      P('M-14 -32 Q-22 -24 -18 -14 M14 -32 Q22 -24 18 -14', K, null, 2.4),
      P('M-10 -40 Q0 -36 10 -40 L10 -44 Q0 -40 -10 -44 Z', 'red', 'red', 1.4),
    ];
  },
  sheep() {
    return [
      P('M-14 -10 V0 M-4 -12 V0 M8 -12 V0 M16 -10 V0', K, null, 3.4),
      P(fluffD(2, -24, 24, 15, 12), K, 'cream', 2.2),
      E(-24, -30, 7.5, 10, K, 'gray', 2, 'hatch'),
      P('M-30 -38 Q-38 -38 -38 -33 Q-33 -32 -29 -34', K, 'gray', 1.4),
      dot(-27, -30, 1.4), dot(-21, -30, 1.4),
    ];
  },
  snowman(o = {}) {
    return [
      C(0, -22, 22, K, 'cream', 2.4),
      C(0, -56, 14, K, 'cream', 2.4),
      P('M-16 -68 H16', o.hatCol || 'ink', null, 3),
      P('M-10 -68 V-84 H10 V-68', o.hatCol || 'ink', o.hatCol || 'ink', 2),
      dot(-5, -58, 1.8), dot(5, -58, 1.8),
      P('M0 -54 L11 -52 L0 -50 Z', 'orange', 'orange', 1.4),
      P('M-11 -45 Q0 -40 11 -45 L11 -40 Q0 -36 -11 -40 Z', 'red', 'red', 1.4),
      dot(0, -28, 2, 'ink'), dot(0, -18, 2, 'ink'),
      P('M-20 -32 L-36 -44 M20 -32 L36 -44 M-31 -40 L-34 -48 M31 -40 L34 -48', 'brown', null, 2),
    ];
  },
};

/* ---------------- 물건 (바닥 기준) ---------------- */
const PROPS = {
  xmasTree: () => [
    R(-6, -14, 12, 14, K, 'brown', 2),
    P('M0 -96 L-22 -66 H-12 L-30 -40 H-18 L-38 -14 H38 L18 -40 H30 L12 -66 H22 Z', K, 'green', 2.4, 'hatch'),
    P('M-16 -58 Q0 -50 16 -60 M-24 -32 Q0 -22 26 -34', 'yellow', null, 1.8),
    C(-8, -46, 3.2, null, 'red'), C(10, -38, 3.2, null, 'blue'), C(-14, -24, 3.2, null, 'yellow'), C(14, -20, 3.2, null, 'red'), C(4, -72, 3, null, 'red'),
    P(star(0, -98, 9, 4), 'orange', 'yellow', 1.6),
  ],
  pine: () => [
    P('M-3 0 V-10 M3 0 V-10', 'brown', null, 2.4),
    P('M0 -62 L-14 -40 H-8 L-20 -22 H-12 L-24 -8 H24 L12 -22 H20 L8 -40 H14 Z', K, 'green', 2, 'hatch'),
    P('M-6 -50 L0 -58 L6 -50 M-12 -30 L-6 -34 M8 -30 L14 -32', 'cream', null, 2.4),
  ],
  house: () => [
    P('M-38 0 V-48 H38 V0', K, 'cream', 2.4),
    P('M-46 -46 L0 -82 L46 -46 Z', K, 'red', 2.4, 'hatch'),
    P('M22 -64 V-84 H32 V-56', K, 'brown', 2),
    P('M-8 0 V-24 Q0 -34 8 -24 V0', K, 'blue', 2),
    R(-30, -38, 14, 13, K, 'yellow', 1.8), R(16, -38, 14, 13, K, 'yellow', 1.8),
    P('M-23 -38 V-25 M23 -38 V-25', K, null, 1.2),
    P('M-46 -46 Q0 -86 46 -46', 'cream', null, 3.4),
  ],
  fireplace: () => [
    R(-40, -70, 80, 70, K, 'red', 2.4, 'hatch'),
    P('M-40 -52 H40 M-40 -34 H40 M-40 -16 H40', 'red', null, 1.2),
    R(-46, -78, 92, 8, K, 'brown', 2.2),
    P('M-24 0 V-34 Q0 -54 24 -34 V0 Z', K, 'ink', 2),
    P('M-12 -2 Q-10 -20 -2 -14 Q0 -30 6 -16 Q12 -22 12 -2 Z', 'orange', 'yellow', 1.6),
    P('M-16 -1 H16', 'brown', null, 4),
    P('M-36 -78 Q-26 -88 -16 -80 Q-6 -90 4 -80 Q14 -90 24 -80 Q32 -88 38 -78', 'green', null, 3),
    C(-12, -82, 2.6, null, 'red'), C(16, -82, 2.6, null, 'red'),
  ],
  bicycle: () => [
    C(-28, -18, 17, K, null, 2.2), C(28, -18, 17, K, null, 2.2),
    P('M-28 -18 H0 L-8 -42 Z M-8 -42 L22 -44 L0 -18 M22 -44 L28 -18', 'red', null, 2.4),
    P('M-14 -46 H-2', 'brown', null, 4), P('M18 -52 Q22 -56 30 -52', 'brown', null, 2.6),
    P('M22 -44 L20 -52', 'red', null, 2),
  ],
  snowmanProp: () => SUBJECTS.snowman({ hatCol: 'ink' }),
  lamp: () => [
    P('M0 0 V-86', K, null, 3), P('M-6 0 H6', K, null, 4),
    P('M-8 -86 H8 L5 -98 H-5 Z', K, 'yellow', 2),
    C(0, -92, 16, null, 'yellow', 1, 'hatch'),
  ],
  bench: () => [
    P('M-36 -18 H36 M-36 -30 H36', 'brown', null, 4),
    P('M-30 0 V-30 M30 0 V-30', K, null, 3),
  ],
  sled: () => [
    P('M-26 -12 H22 Q30 -12 30 -20', K, null, 2.6),
    R(-22, -24, 40, 8, K, 'red', 2.2, 'hatch'),
    P('M-16 -16 V-12 M12 -16 V-12', K, null, 2),
  ],
  // 작은 물건
  gift: () => { const c = pick(['red', 'green', 'navy', 'yellow']); return [
    R(-14, -24, 28, 24, K, c, 2.2, 'hatch'), R(-16, -30, 32, 7, K, c, 2.2),
    P('M0 -30 V0', pick(['yellow', 'cream', 'red']), null, 4),
    P('M0 -30 Q-12 -42 -8 -44 Q-2 -44 0 -30 Q2 -44 8 -44 Q12 -42 0 -30 Z', K, 'yellow', 1.6),
  ]; },
  cake: () => [
    E(0, -1, 24, 4, K, 'cream', 1.6),
    R(-20, -20, 40, 18, K, 'pink', 2.2, 'hatch'), R(-13, -34, 26, 14, K, 'cream', 2.2),
    P('M-20 -20 Q-15 -14 -10 -20 Q-5 -14 0 -20 Q5 -14 10 -20 Q15 -14 20 -20', K, null, 1.4),
    P('M-6 -34 V-44 M6 -34 V-44', 'blue', null, 3),
    P('M-6 -50 Q-3 -47 -6 -44 Q-9 -47 -6 -50 Z M6 -50 Q9 -47 6 -44 Q3 -47 6 -50 Z', 'orange', 'yellow', 1.2),
    C(-8, -36, 2.6, null, 'red'), C(8, -36, 2.6, null, 'red'),
  ],
  cup: () => { const c = pick(['red', 'green', 'navy', 'cream']); return [
    E(0, -1, 20, 4, K, 'cream', 1.6),
    P('M-13 -26 Q-14 -2 0 -2 Q14 -2 13 -26 Z', K, c, 2.2),
    P('M13 -21 Q22 -20 20 -13 Q18 -8 11 -9', K, null, 2),
    E(0, -26, 13, 3.4, K, 'brown', 1.6),
    P('M-5 -34 Q-9 -40 -5 -46 M3 -34 Q-1 -40 3 -46', 'gray', null, 1.6),
  ]; },
  books: () => [
    R(-18, -10, 36, 10, K, 'red', 2, 'hatch'), R(-15, -20, 32, 10, K, 'navy', 2), R(-19, -30, 34, 10, K, 'green', 2, 'hatch'),
    P('M-12 -15 H8', 'yellow', null, 1.4),
  ],
  laptop: () => [
    P('M-24 0 H24 L20 -5 H-20 Z', K, 'gray', 2), R(-17, -28, 34, 23, K, 'sky', 2, 'hatch', 2),
  ],
  flowers: () => [
    P('M-10 0 L-12 -16 H12 L10 0 Z', K, 'brown', 2, 'hatch'),
    P('M0 -16 V-34 M-6 -16 L-12 -30 M6 -16 L12 -28', 'green', null, 2),
    C(0, -38, 5, K, 'pink', 1.6), C(-13, -33, 4.5, K, 'yellow', 1.6), C(13, -31, 4.5, K, 'red', 1.6),
    dot(0, -38, 1.6, 'yellow'),
  ],
  bouquet: () => [
    P('M0 0 L-16 -28 H16 Z', K, 'cream', 2, 'hatch'),
    C(-9, -32, 6, K, 'pink', 1.6), C(3, -36, 6, K, 'red', 1.6), C(12, -29, 5, K, 'yellow', 1.6), C(-2, -26, 5, K, 'purple', 1.4),
    P('M-4 -10 Q0 -6 4 -10 L0 -4 Z', 'red', 'red', 1.2),
  ],
  letter: () => [
    R(-16, -22, 32, 22, K, 'cream', 2), P('M-16 -22 L0 -10 L16 -22', K, null, 1.8),
    P(heartD(0, -10, 3.6), 'red', 'red', 1),
  ],
  suitcase: () => [
    R(-18, -32, 36, 30, K, pick(['brown', 'red', 'navy']), 2.2, 'hatch', 3),
    P('M-7 -32 V-38 H7 V-32', K, null, 2.2),
    C(-8, -20, 4, null, 'yellow'), R(4, -16, 9, 6, null, 'sky', 1),
    C(-12, -1, 2, K, null, 1.4), C(12, -1, 2, K, null, 1.4),
  ],
  camera: () => [
    R(-18, -24, 36, 22, K, 'ink', 2, undefined, 3), R(-8, -28, 12, 5, K, 'ink', 1.6),
    C(0, -13, 7.5, K, 'gray', 1.8), C(0, -13, 3.5, null, 'sky'), dot(12, -20, 1.6, 'yellow'),
  ],
  guitar: () => [
    P('M0 -2 Q-14 -2 -12 -14 Q-10 -20 -6 -22 Q-12 -30 -4 -36 Q4 -38 6 -32 Q12 -26 8 -20 Q16 -14 12 -6 Q8 -2 0 -2 Z', K, 'orange', 2, 'hatch'),
    C(-2, -18, 3, null, 'ink'), P('M2 -30 L14 -62', 'brown', null, 3), R(11, -68, 6, 8, K, 'brown', 1.4),
  ],
  ball: () => [C(0, -12, 12, K, 'cream', 2.2), P(star(0, -12, 5, 4, 5), 'ink', 'ink', 1), P('M0 -17 V-24 M4.7 -13.5 L11 -15 M-4.7 -13.5 L-11 -15 M3 -8 L7 -2 M-3 -8 L-7 -2', K, null, 1.2)],
  trophy: () => [
    R(-10, -6, 20, 6, K, 'brown', 1.8),
    P('M-3 -6 V-14 M3 -6 V-14', K, null, 2),
    P('M-14 -38 H14 Q14 -14 0 -14 Q-14 -14 -14 -38 Z', K, 'yellow', 2.2, 'hatch'),
    P('M-14 -34 Q-24 -34 -20 -24 Q-17 -20 -11 -22 M14 -34 Q24 -34 20 -24 Q17 -20 11 -22', K, null, 1.8),
    P(star(0, -28, 5, 2.2), 'orange', 'orange', 1),
  ],
  tangerines: () => [
    P('M-22 -12 Q-20 0 0 0 Q20 0 22 -12 Z', K, 'sky', 2, 'hatch'),
    C(-9, -16, 7.5, K, 'orange', 1.8), C(8, -17, 7.5, K, 'orange', 1.8), C(0, -26, 7.5, K, 'orange', 1.8),
    P('M0 -33 Q4 -38 9 -36 Q5 -32 0 -33 Z', 'green', 'green', 1.2),
  ],
  bungeo: () => {
    const fish = (x, y) => [
      P(`M${x - 16} ${y} Q${x - 8} ${y - 9} ${x + 8} ${y - 6} L${x + 16} ${y - 11} L${x + 14} ${y} L${x + 16} ${y + 11} L${x + 8} ${y + 6} Q${x - 8} ${y + 9} ${x - 16} ${y} Z`, K, 'orange', 2, 'hatch'),
      dot(x - 10, y - 2, 1.4), P(`M${x - 4} ${y - 3} Q${x - 1} ${y} ${x - 4} ${y + 3} M${x + 2} ${y - 3} Q${x + 5} ${y} ${x + 2} ${y + 3}`, 'brown', null, 1.2),
    ];
    return [...fish(0, -8), ...fish(6, -22), P('M-6 -34 Q-10 -40 -6 -46 M4 -34 Q0 -40 4 -46', 'gray', null, 1.4)];
  },
  sweetPotato: () => [
    P('M-20 -8 Q-16 -20 0 -18 Q18 -18 20 -8 Q16 0 0 -1 Q-16 0 -20 -8 Z', K, 'purple', 2, 'hatch'),
    P('M-4 -18 Q2 -12 10 -16 Q4 -6 -2 -10 Z', 'yellow', 'yellow', 1),
    P('M-6 -24 Q-10 -30 -6 -36 M6 -24 Q2 -30 6 -36', 'gray', null, 1.4),
  ],
  bowl: () => [
    E(0, -20, 22, 5, K, 'cream', 1.8),
    P('M-22 -20 Q-20 0 0 0 Q20 0 22 -20', K, 'navy', 2, 'hatch'),
    E(-7, -21, 5, 2.4, K, 'cream', 1), E(5, -22, 5, 2.4, K, 'cream', 1), P('M-14 -20 H-10 M10 -20 H15', 'yellow', null, 2),
    P('M-6 -28 Q-10 -34 -6 -40 M4 -28 Q0 -34 4 -40', 'gray', null, 1.4),
  ],
  cheers: () => [
    P('M-14 0 H-4 M-9 0 V-14 M-16 -38 L-2 -38 L-4 -22 Q-9 -14 -14 -22 Z', K, 'yellow', 1.8, 'hatch'),
    P('M4 0 H14 M9 0 V-14 M2 -38 L16 -38 L14 -22 Q9 -14 4 -22 Z', K, 'pink', 1.8, 'hatch'),
    P('M-2 -44 L0 -50 M4 -46 L8 -50 M-6 -46 L-8 -50', 'yellow', null, 1.6),
  ],
  chicken: () => [
    P('M-16 0 L-20 -24 H20 L16 0 Z', K, 'red', 2, 'hatch'),
    P('M-10 -24 Q-12 -36 -4 -36 Q2 -34 0 -24 M2 -24 Q4 -38 12 -34 Q16 -28 10 -24', K, 'orange', 1.8, 'hatch'),
    P('M-12 -12 H12', 'cream', null, 3),
  ],
  candle: () => [R(-5, -26, 10, 26, K, 'cream', 2), P('M0 -36 Q4 -31 0 -27 Q-4 -31 0 -36 Z', 'orange', 'yellow', 1.4)],
  gamepad: () => [P('M-18 -10 Q-22 -22 -10 -22 H10 Q22 -22 18 -10 Q16 -2 9 -6 H-9 Q-16 -2 -18 -10 Z', K, 'gray', 2), P('M-11 -15 H-5 M-8 -18 V-12', 'ink', null, 1.6), dot(8, -16, 1.8, 'red'), dot(12, -13, 1.8, 'blue')],
  dumbbell: () => [P('M-14 -8 H14', K, null, 3), R(-20, -16, 6, 16, K, 'ink', 1.6), R(14, -16, 6, 16, K, 'ink', 1.6)],
  gradCap: () => [P('M-18 -16 L0 -24 L18 -16 L0 -8 Z', K, 'ink', 1.8), P('M-9 -13 V-6 Q0 -2 9 -6 V-13', K, 'ink', 1.6), P('M18 -16 V-4', 'yellow', null, 1.6), dot(18, -3, 2, 'yellow')],
  balloons: () => [
    P('M0 0 Q-4 -30 -12 -60 M0 0 Q2 -34 4 -70 M0 0 Q6 -28 18 -56', K, null, 1),
    E(-12, -68, 9, 11, K, 'red', 1.8), E(4, -80, 9, 11, K, 'yellow', 1.8), E(18, -64, 9, 11, K, 'sky', 1.8),
  ],
};
const BIG_PROPS = new Set(['xmasTree', 'pine', 'house', 'fireplace', 'bicycle', 'snowmanProp', 'lamp', 'bench', 'sled']);

/* ---------------- 하늘 장식 ---------------- */
const SKY = {
  moon: (x, y) => [P(`M${x + 6} ${y - 18} A20 20 0 1 0 ${x + 10} ${y + 16} A16 16 0 0 1 ${x + 6} ${y - 18} Z`, 'yellow', 'yellow', 1.8, 'hatch')],
  sun: (x, y) => { let rays = ''; for (let i = 0; i < 10; i++) { const a = (i * 36 * Math.PI) / 180; rays += `M${r1(x + 18 * Math.cos(a))} ${r1(y + 18 * Math.sin(a))} L${r1(x + 26 * Math.cos(a))} ${r1(y + 26 * Math.sin(a))} `; } return [P(rays, 'orange', null, 2), C(x, y, 13, 'orange', 'yellow', 2, 'hatch')]; },
  plane: (x, y) => [P(`M${x - 22} ${y} Q${x} ${y - 6} ${x + 22} ${y - 2} Q${x + 26} ${y + 2} ${x + 20} ${y + 4} L${x - 20} ${y + 4} Z`, K, 'cream', 2), P(`M${x - 2} ${y + 1} L${x - 12} ${y + 14} H${x - 4} L${x + 8} ${y + 2} M${x - 18} ${y} L${x - 24} ${y - 10} H${x - 18} L${x - 12} ${y}`, K, 'red', 1.8), P(`M${x - 40} ${y + 6} H${x - 28} M${x - 46} ${y + 12} H${x - 30}`, 'gray', null, 1.4)],
  birds: (x, y) => [P(`M${x - 14} ${y} Q${x - 9} ${y - 6} ${x - 4} ${y} Q${x + 1} ${y - 6} ${x + 6} ${y} M${x + 10} ${y - 10} Q${x + 14} ${y - 14} ${x + 18} ${y - 10} Q${x + 22} ${y - 14} ${x + 26} ${y - 10}`, K, null, 1.8)],
  fireworks: (x, y) => { const col = pick(['red', 'yellow', 'pink', 'sky']); let d = ''; for (let i = 0; i < 12; i++) { const a = (i * 30 * Math.PI) / 180; d += `M${r1(x + 7 * Math.cos(a))} ${r1(y + 7 * Math.sin(a))} L${r1(x + 20 * Math.cos(a))} ${r1(y + 20 * Math.sin(a))} `; } return [P(d, col, null, 2), dot(x, y, 2.4, col)]; },
  stars: (x, y) => [P(star(x, y, 7, 3) + star(x + 30, y + 14, 5, 2.2) + star(x - 26, y + 18, 4, 1.8), 'yellow', 'yellow', 1.2)],
  hearts: (x, y) => [P(heartD(x, y, 6) + heartD(x + 24, y + 12, 4), 'red', 'red', 1.4)],
  notes: (x, y) => [P(`M${x} ${y} V${y - 18} L${x + 12} ${y - 22} V${y - 4} M${x + 22} ${y + 6} V${y - 10}`, K, null, 1.8), E(x - 3, y, 4, 3, K, 'ink', 1), E(x + 9, y - 4, 4, 3, K, 'ink', 1), E(x + 19, y + 6, 4, 3, K, 'ink', 1)],
  clouds: (x, y) => [P(`M${x - 24} ${y} Q${x - 26} ${y - 12} ${x - 12} ${y - 12} Q${x - 8} ${y - 24} ${x + 6} ${y - 18} Q${x + 22} ${y - 20} ${x + 22} ${y - 6} Q${x + 30} ${y} ${x + 22} ${y + 4} H${x - 20} Q${x - 30} ${y + 2} ${x - 24} ${y} Z`, K, 'cream', 1.8)],
  sparkles: (x, y) => [P(`M${x} ${y - 7} V${y + 7} M${x - 7} ${y} H${x + 7} M${x + 34} ${y + 14} V${y + 24} M${x + 29} ${y + 19} H${x + 39}`, 'yellow', null, 2)],
  letterFly: (x, y) => [...place(PROPS.letter(), x, y + 10, 0.8)],
};

/* ---------------- 배경 ---------------- */
const G = 206; // 땅 높이
const SETTINGS = {
  snow: { name: '눈 내린 언덕', bg: 'cream', draw: () => [
    P(`M0 ${G - 10} Q80 ${G - 30} 160 ${G - 14} Q240 ${G} 320 ${G - 22}`, 'sky', null, 2),
    ...place(PROPS.pine(), 30, G - 16, 0.6), ...place(PROPS.pine(), 292, G - 20, 0.5),
    P(`M10 ${G + 10} H310`, K, null, 1.6),
  ] },
  night: { name: '별이 뜬 밤', bg: 'navy', dark: true, draw: () => [
    P(`M0 ${G - 6} Q90 ${G - 26} 170 ${G - 8} Q250 ${G + 6} 320 ${G - 16}`, 'cream', null, 2),
    ...SKY.moon(262, 46),
    P(star(60, 40, 4, 1.8) + star(120, 26, 3, 1.3) + star(200, 50, 3.5, 1.5) + star(30, 90, 2.6, 1.1) + star(300, 100, 3, 1.3), 'yellow', 'yellow', 1),
  ] },
  indoor: { name: '따뜻한 방 안', bg: 'cream', draw: () => [
    P(`M0 ${G - 30} H320`, 'brown', null, 1.6),
    P(`M0 ${G - 30} H320 V240 H0 Z`, null, 'brown', 1, 'hatch'),
    R(126, 28, 68, 70, K, 'sky', 2.4, 'hatch'), P('M160 28 V98 M126 63 H194', K, null, 2),
    P(flakeD(140, 44, 4) + flakeD(178, 50, 3) + flakeD(150, 84, 3) + flakeD(184, 82, 4), 'cream', null, 1.4),
    C(160, 22, 10, 'green', null, 4), P('M155 30 L160 26 L165 30', 'red', null, 2),
    P(`M120 98 H200`, K, null, 3),
  ] },
  cafe: { name: '창가 카페', bg: 'cream', table: true, draw: () => [
    R(28, 24, 264, 96, K, 'sky', 2.4, 'hatch'), P('M116 24 V120 M204 24 V120', K, null, 2.4),
    P('M28 32 Q60 44 92 32 Q124 44 156 32 Q188 44 220 32 Q252 44 292 32', 'red', null, 3),
    P(flakeD(60, 70, 4) + flakeD(150, 58, 3) + flakeD(250, 80, 4) + flakeD(180, 98, 3), 'cream', null, 1.4),
    P(`M0 ${G} H320`, K, null, 1.6),
  ] },
  study: { name: '연구실', bg: 'cream', table: true, draw: () => [
    R(70, 26, 180, 74, 'brown', 'green', 4), P('M90 50 Q110 40 130 52 M150 60 H200 M96 78 H140', 'cream', null, 1.6),
    P('M70 100 H250', 'brown', null, 3),
    ...place(PROPS.books(), 34, 120, 0.9), P('M14 120 H60', 'brown', null, 3),
    P(`M0 ${G} H320`, K, null, 1.6),
  ] },
  city: { name: '반짝이는 도시', bg: 'navy', dark: true, draw: () => {
    const out = [];
    let x = 0;
    while (x < 320) {
      const w = 26 + Math.floor(rnd() * 22); const h = 50 + Math.floor(rnd() * 70);
      out.push(R(x, G - h, w, h, 'cream', 'blue', 1.6, 'hatch'));
      for (let wy = G - h + 10; wy < G - 12; wy += 14) for (let wx = x + 6; wx < x + w - 6; wx += 10) if (rnd() > 0.45) out.push(R(wx, wy, 4, 6, null, 'yellow', 1));
      x += w + 4;
    }
    out.push(P(`M0 ${G} H320`, 'cream', null, 2), ...SKY.moon(272, 36));
    return out;
  } },
  sea: { name: '겨울 바다', bg: 'cream', draw: () => [
    P('M0 120 H320', 'navy', null, 2),
    P('M0 120 H320 V170 H0 Z', null, 'sky', 1, 'hatch'),
    P('M10 140 Q25 134 40 140 T70 140 M110 152 Q125 146 140 152 T170 152 M210 136 Q225 130 240 136 T270 136', 'navy', null, 1.6),
    P(`M0 170 Q160 160 320 172`, 'yellow', null, 2),
    P(`M0 172 Q160 162 320 174 V${G + 34} H0 Z`, null, 'yellow', 1, 'hatch'),
  ] },
  mountain: { name: '설산', bg: 'sky', draw: () => [
    P('M0 160 L70 70 L120 130 L180 50 L250 140 L290 100 L320 130 V180 H0 Z', K, 'cream', 2.2),
    P('M58 86 L70 70 L82 86 L74 82 L66 88 Z M166 68 L180 50 L194 68 L184 64 L174 70 Z', K, 'cream', 1.6),
    P('M0 160 L70 70 L120 130 L180 50 L250 140 L290 100 L320 130', 'navy', null, 2.4),
    ...place(PROPS.pine(), 40, G - 10, 0.55), ...place(PROPS.pine(), 280, G - 8, 0.6),
    P(`M0 ${G - 8} Q160 ${G - 24} 320 ${G - 6}`, K, null, 1.6),
  ] },
  village: { name: '우리 동네', bg: 'cream', draw: () => [
    P('M0 150 Q100 130 200 150 T320 140', 'green', null, 1.6),
    P(`M0 ${G - 4} H320`, K, null, 1.6),
    P('M232 196 V178 M248 196 V178 M264 196 V178 M280 196 V178 M296 196 V178 M226 184 H302', 'brown', null, 2),
  ] },
  sunrise: { name: '새해 첫 해돋이', bg: 'cream', draw: () => {
    let rays = ''; for (let i = 0; i < 9; i++) { const a = ((-170 + i * 20) * Math.PI) / 180; rays += `M${r1(160 + 52 * Math.cos(a))} ${r1(150 + 52 * Math.sin(a))} L${r1(160 + 72 * Math.cos(a))} ${r1(150 + 72 * Math.sin(a))} `; }
    return [P(rays, 'orange', null, 2.6), C(160, 150, 42, 'red', 'red', 2.4, 'hatch'),
      { t: 'path', d: 'M-4 160 Q90 136 160 152 Q235 168 324 146 V244 H-4 Z', s: null, f: 'cream', w: 1 },
      P('M0 160 Q90 136 160 152 Q235 168 320 146', 'green', null, 2.4)];
  } },
};

/* ---------------- 글 읽기 ---------------- */
const KW = {
  // 인물
  family: ['가족', '식구', '부모님', '우리 집 식구'], mom: ['엄마', '어머니', '어머님'], dad: ['아빠', '아버지', '아버님'],
  grand: ['할머니', '할아버지', '할매', '할배'], sibling: ['언니', '오빠', '누나', '동생', '형아', '형님'],
  child: ['아이', '아기', '조카', '딸', '아들'], prof: ['교수', '선생님', '스승', '은사'],
  friend: ['친구', '우정', '베프', '동기', '짝꿍', '친해'], couple: ['연인', '애인', '여자친구', '남자친구', '자기야', '여보'],
  coworker: ['동료', '팀장', '선배', '후배', '대리', '과장', '팀원'],
  // 동물
  dog: ['강아지', '멍멍', '댕댕', '반려견', '푸들', '말티즈', '시바', '리트리버', '산책'], cat: ['고양이', '냥', '야옹', '집사'],
  rabbit: ['토끼'], bear: ['곰', '곰돌이'], penguin: ['펭귄'], sheep: ['양띠', '정미년', '양떼', '어린 양', '아기 양', '양 인형'],
  snowman: ['눈사람'],
  // 장소
  sea: ['바다', '해변', '파도', '부산', '제주', '강릉'], mountain: ['등산', '산에', '산 정상', '스키', '설산', '보드'],
  city: ['도시', '서울', '야경', '퇴근', '회사'], cafe: ['카페', '커피', '라떼', '디저트'],
  study: ['연구실', '연구', '논문', '수업', '강의', '랩실', '공부', '시험', '학교', '학기', '과제'],
  indoor: ['벽난로', '집에서', '방에서', '거실', '이불', '집콕'], village: ['고향', '시골', '동네', '마을', '본가'],
  night: ['밤', '별빛', '별이', '밤하늘', '야경', '잘 자', '잘자', '달빛', '보름달'], sunrise: ['해돋이', '일출', '첫 해', '새해 첫'],
  // 물건
  xmasTree: ['크리스마스', '트리', '성탄', '메리', '산타'], gift: ['선물', '감사', '고마', '고맙', '덕분'],
  cake: ['생일', '케이크', '케익', '생신', '빵집', '디저트'], cup: ['커피', '차 한', '한잔', '한 잔', '라떼', '핫초코', '코코아', '수다'],
  books: ['책을', '책 ', '공부', '논문', '독서', '도서관'], laptop: ['노트북', '코딩', '개발', '컴퓨터', '야근', '과제'],
  flowers: ['꽃', '화분', '봄'], bouquet: ['축하', '합격', '졸업', '결혼', '승진', '취업'], letter: ['편지', '엽서', '마음을'],
  suitcase: ['여행', '해외', '휴가', '비행기', '떠나'], camera: ['사진', '카메라', '추억'], guitar: ['기타', '노래', '음악', '공연', '콘서트', '밴드'],
  ball: ['축구', '공차', '운동장'], trophy: ['합격', '우승', '성공', '승진', '1등', '대상'],
  tangerines: ['귤', '감귤', '한라봉'], bungeo: ['붕어빵', '호떡', '길거리'], sweetPotato: ['군고구마', '고구마'],
  bowl: ['떡국', '라면', '국수', '밥 한', '밥한', '집밥', '밥 먹'], cheers: ['건배', '파티', '와인', '술 한', '맥주', '송년회'],
  chicken: ['치킨', '치맥'], candle: ['촛불', '초 '], gamepad: ['게임', '롤', '닌텐도', '플스'], dumbbell: ['헬스', '운동', '다이어트', 'pt'],
  gradCap: ['졸업', '학위', '석사', '박사'], balloons: ['풍선', '파티', '축하해'], bicycle: ['자전거', '라이딩', '따릉이'],
  house: ['우리 집', '집에', '이사', '새집', '집들이'], fireplace: ['벽난로'], sled: ['썰매', '눈썰매'], lamp: ['산책', '거리'],
  // 하늘
  plane: ['비행기', '해외', '출국'], fireworks: ['새해', '불꽃', '카운트다운', '2027', '송년'], hearts: ['사랑', '좋아해', '보고 싶', '보고싶'],
  notes: ['노래', '음악', '콘서트', '캐롤', '캐럴'], sparkles: ['축하', '반짝', '행운', '소원', '꿈'], birds: ['자유', '날아', '훨훨'],
  snowfall: ['눈', '겨울', '추워', '춥', '함박', '첫눈', '12월', '연말'], sun: ['햇살', '따뜻', '맑은', '봄'],
};
const COLOR_WORDS = { red: ['빨간', '빨강', '붉은', '레드'], navy: ['남색', '네이비'], blue: ['파란', '파랑', '블루'], green: ['초록', '녹색', '그린'], yellow: ['노란', '노랑', '옐로'], pink: ['분홍', '핑크'], purple: ['보라', '퍼플'], brown: ['갈색', '브라운'], cream: ['하얀', '흰'], ink: ['검은', '까만', '블랙'] };
const NUMS = { 한: 1, 하나: 1, 두: 2, 둘: 2, 세: 3, 셋: 3, 네: 4, 넷: 4, 다섯: 5 };

function scan(text) {
  const t = text.toLowerCase();
  const hits = {};
  for (const [id, words] of Object.entries(KW)) {
    let n = 0; let last = -1;
    for (const w of words) { let i = t.indexOf(w); while (i !== -1) { n++; last = Math.max(last, i); i = t.indexOf(w, i + w.length); } }
    if (n) hits[id] = { n, last };
  }
  return hits;
}
function countNear(text, words) {
  for (const w of words) {
    const re = new RegExp(`${w}\\s*(\\d|한|두|세|네|다섯)\\s*(마리|명)|(\\d|두|세|네|다섯)\\s*마리\\s*(의\\s*)?${w}`);
    const m = text.match(re);
    if (m) { const v = m[1] || m[3]; return Math.min(4, Number(v) || NUMS[v] || 1); }
  }
  return 0;
}

/* ---------------- 장면 만들기 ---------------- */
export function composeScene({ text = '', to = '', category = '', hint = '', seed = 0 }) {
  const all = `${to} ${text} ${hint} ${hint}`; // 그림 주문은 두 배로 반영
  rnd = seeded(hash(all) + seed * 7919);
  const h = scan(all);
  const has = (id) => !!h[id];
  const score = (id) => (h[id] ? h[id].n : 0);

  // 1) 장소
  const settingScores = {
    study: score('study') * 1.2 + (category === 'prof' ? 1.4 : 0), cafe: score('cafe') * 1.3 + (category === 'colleague' ? 0.8 : 0),
    indoor: score('indoor') * 1.5 + (has('fireplace') ? 1 : 0) + (category === 'family' ? 0.9 : 0), sea: score('sea') * 1.6, mountain: score('mountain') * 1.4,
    city: score('city') * 1.2, village: score('village') * 1.5, night: score('night') * 1.1, sunrise: score('sunrise') * 2 + (has('fireworks') && !has('night') ? 0.4 : 0),
    snow: 0.8 + score('snowfall') * 0.3,
  };
  let setting = Object.entries(settingScores).sort((a, b) => b[1] - a[1])[0][0];
  const S = SETTINGS[setting];
  K = S.dark ? 'cream' : 'ink';
  const shapes = [...S.draw()];

  // 2) 등장인물
  const accent = Object.entries(COLOR_WORDS).find(([, ws]) => ws.some((w) => all.includes(w)))?.[0];
  const people = [];
  const add = (o) => people.length < 5 && people.push(o);
  if (has('family')) { add({ coat: 'red' }); add({ coat: 'navy', style: 0 }); add({ kind: 'child' }); }
  if (has('mom')) add({ style: 1, coat: accent || 'red' });
  if (has('dad')) add({ style: 0, coat: 'navy', glasses: rnd() > 0.5 });
  if (has('grand')) add({ hair: 'gray', glasses: true, style: 2, coat: 'brown' });
  if (has('sibling')) add({});
  if (has('child')) add({ kind: 'child' });
  if (has('prof') || category === 'prof') { add({ hair: rnd() > 0.5 ? 'gray' : 'ink', glasses: true, coat: 'brown', style: 0 }); add({ cap: has('gradCap'), coat: accent || 'navy' }); }
  if (has('couple')) { add({ style: 1, coat: accent || 'red' }); add({ style: 0, coat: 'navy' }); }
  if (has('friend') || (category === 'friend' && !people.length)) { add({ coat: accent }); add({ style: 3 }); const n = countNear(all, ['친구']); for (let i = 2; i < n; i++) add({}); }
  if (has('coworker') || (category === 'colleague' && !people.length)) { add({ coat: 'navy' }); add({ coat: 'green' }); }
  if (category === 'family' && !people.length) { add({ coat: 'red' }); add({ coat: 'navy' }); }
  if (has('gradCap') && people.length && !people.some((p) => p.cap)) people[people.length > 1 ? 1 : 0].cap = true;

  const animals = [];
  for (const a of ['dog', 'cat', 'rabbit', 'bear', 'penguin', 'sheep']) {
    if (!has(a)) continue;
    const n = Math.max(1, countNear(all, KW[a]));
    for (let i = 0; i < n && animals.length < 4; i++) animals.push({ kind: a, col: i === 0 && accent && a !== 'penguin' ? accent : undefined });
  }
  if (has('snowman')) animals.push({ kind: 'snowman' });
  if (!people.length && !animals.length) {
    if (has('fireworks') || has('sunrise')) animals.push({ kind: 'sheep' });
    else { add({ coat: accent }); add({ style: 3 }); }
  }

  // 3) 물건
  const propIds = Object.keys(PROPS).filter((id) => has(id) && !(id === 'books' && setting === 'study'));
  if (setting === 'indoor' && !propIds.includes('fireplace') && rnd() > 0.35) propIds.push('fireplace');
  if (setting === 'snow' && !propIds.some((p) => BIG_PROPS.has(p)) && rnd() > 0.5) propIds.push(rnd() > 0.5 ? 'xmasTree' : 'pine');
  const ranked = propIds.sort((a, b) => score(b) - score(a) || h[b]?.last - h[a]?.last);
  const big = ranked.filter((p) => BIG_PROPS.has(p)).slice(0, 2);
  const small = ranked.filter((p) => !BIG_PROPS.has(p)).slice(0, S.table ? 3 : 4);

  // 4) 배치
  const leftEdge = big[0] ? 58 : 34;
  const rightEdge = big[1] ? 262 : 286;
  if (big[0]) shapes.push(...place(PROPS[big[0]](), 46 + jit(4), G, big[0] === 'house' ? 0.95 : 1));
  if (big[1]) shapes.push(...place(PROPS[big[1]](), 276 + jit(4), G, big[1] === 'house' ? 0.95 : 1, true));

  const cast = [...people.map((p) => ({ ...p, kind: p.kind || 'person' })), ...animals];
  const tableW = S.table ? 110 : 0;
  const slots = cast.length;
  const span = rightEdge - leftEdge - tableW;
  const step = span / (slots + 1);
  const crowd = slots >= 4 ? 0.78 : slots === 3 ? 0.88 : 1;
  const tableX = 160;
  let castX = [];
  for (let i = 0; i < slots; i++) {
    let x = leftEdge + step * (i + 1);
    if (S.table && x > tableX - tableW / 2 - 6) x += tableW;
    castX.push(x + jit(5));
  }
  if (!S.table && slots === 1) castX = [160 + jit(10)];
  if (S.table) {
    shapes.push(P(`M${tableX - 52} ${G - 50} H${tableX + 52}`, 'brown', null, 5), P(`M${tableX - 40} ${G - 50} L${tableX - 44} ${G} M${tableX + 40} ${G - 50} L${tableX + 44} ${G}`, 'brown', null, 3));
  }
  cast.forEach((c, i) => {
    const x = castX[i];
    const facing = x > 160;
    if (c.kind === 'person') shapes.push(...place(SUBJECTS.person(c), x, G, 0.95 * crowd));
    else if (c.kind === 'child') shapes.push(...place(SUBJECTS.person({ style: Math.floor(rnd() * 4) }), x, G, 0.68 * crowd));
    else {
      const sc = { dog: 0.95, cat: 1, rabbit: 1, bear: 1, penguin: 1, sheep: 1.05, snowman: 1.05 }[c.kind] * crowd;
      shapes.push(...place(SUBJECTS[c.kind](c), x, G, sc, c.kind === 'dog' ? facing : false));
    }
  });

  // 작은 물건: 테이블 위 또는 사람 사이 바닥
  if (S.table) {
    small.forEach((p, i) => { shapes.push(...place(PROPS[p](), tableX - 30 + i * 30 + jit(3), G - 52, 0.8)); });
  } else {
    const gaps = [];
    const xs = [leftEdge - 10, ...castX, rightEdge + 10].sort((a, b) => a - b);
    for (let i = 0; i < xs.length - 1; i++) gaps.push((xs[i] + xs[i + 1]) / 2);
    gaps.sort((a, b) => Math.abs(a - 160) - Math.abs(b - 160));
    small.forEach((p, i) => { const x = gaps[i % gaps.length] + (i >= gaps.length ? 16 : 0); shapes.push(...place(PROPS[p](), x, G + 4, 0.72)); });
  }

  // 5) 하늘
  const skyIds = ['plane', 'fireworks', 'hearts', 'notes', 'sparkles', 'birds', 'sun'].filter((id) => has(id));
  if (setting === 'night' || setting === 'city') { const i = skyIds.indexOf('sun'); if (i >= 0) skyIds.splice(i, 1); }
  if (setting === 'sunrise') { const i = skyIds.indexOf('sun'); if (i >= 0) skyIds.splice(i, 1); }
  if (['indoor', 'cafe', 'study'].includes(setting)) ['sun', 'plane', 'birds', 'fireworks'].forEach((id) => { const i = skyIds.indexOf(id); if (i >= 0) skyIds.splice(i, 1); });
  const skySlots = setting === 'indoor' || setting === 'cafe' || setting === 'study' ? [[40, 36], [280, 40]] : [[52, 44], [160, 30], [262, 48]];
  if (setting === 'night' || setting === 'city') skySlots.pop();
  skyIds.slice(0, skySlots.length).forEach((id, i) => { const [x, y] = skySlots[i]; shapes.push(...SKY[id](x + jit(6), y + jit(4))); });
  if (!skyIds.length && !S.dark && setting !== 'sunrise' && setting !== 'indoor') shapes.push(...SKY.clouds(64 + jit(10), 50));

  // 6) 눈 내리기
  const snowy = has('snowfall') || has('xmasTree') || setting === 'snow' || setting === 'mountain' || (S.dark && rnd() > 0.3);
  if (snowy && setting !== 'indoor' && setting !== 'cafe' && setting !== 'study') {
    let d = ''; let dots = 0;
    for (let i = 0; i < 26; i++) {
      const x = 10 + rnd() * 300; const y = 10 + rnd() * 160;
      if (i % 4 === 0) d += flakeD(r1(x), r1(y), 3 + rnd() * 2) + ' ';
      else { shapes.push(dot(r1(x), r1(y), r1(1.3 + rnd() * 1.4), S.dark ? 'cream' : 'sky')); dots++; }
    }
    shapes.push(P(d.trim(), S.dark ? 'cream' : 'sky', null, 1.4));
  }

  // 7) 제목
  const NAMES = { person: '', child: '', dog: '강아지', cat: '고양이', rabbit: '토끼', bear: '곰', penguin: '펭귄', sheep: '양', snowman: '눈사람' };
  const who = [];
  const pc = people.length;
  if (has('family') || has('mom') || has('dad')) who.push('우리 가족');
  else if (has('prof') || category === 'prof') who.push('교수님과 나');
  else if (has('grand') && pc === 1) who.push('할머니');
  else if (pc === 2) who.push('두 사람');
  else if (pc > 2) who.push(`${pc}명의 친구들`);
  else if (pc === 1) who.push('그 사람');
  const an = {};
  animals.forEach((a) => { an[a.kind] = (an[a.kind] || 0) + 1; });
  Object.entries(an).forEach(([k, n]) => who.push(n > 1 ? `${NAMES[k]} ${n}마리` : NAMES[k]));
  const title = `${S.name}의 ${who.filter(Boolean).slice(0, 3).join(', ') || '하루'}`;

  return { title: title.slice(0, 40), bg: S.bg, shapes };
}

// 감지된 요소가 바뀌었는지 비교하는 서명 (같으면 다시 그리지 않음)
export function sceneSignature({ text = '', to = '', category = '', hint = '' }) {
  const h = scan(`${to} ${text} ${hint}`);
  return `${category}|${Object.keys(h).sort().join(',')}|${COLOR_WORDS ? Object.keys(COLOR_WORDS).filter((c) => COLOR_WORDS[c].some((w) => text.includes(w))).join(',') : ''}`;
}
