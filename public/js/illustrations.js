// 손그림(크레용) 느낌 일러스트 모음
// 모든 그림은 320x240 좌표계에서 그리고, 전역 SVG 필터(#wob, #wob2)로 선을 흔들어 손맛을 냅니다.

export const COLORS = {
  ink: '#2e2420', red: '#b8322a', green: '#2f6a45', navy: '#24396e', blue: '#3a5f9e',
  sky: '#86aed0', yellow: '#d9a33a', orange: '#e0703a', pink: '#e39a9a', brown: '#7a4a2e',
  gray: '#8d8f8a', purple: '#7d5e9c', cream: '#f6eedb',
};
// AI 그림 배경 (빈티지 인쇄물 느낌의 단색 바탕)
export const BGS = { cream: null, navy: '#2c4a8f', green: '#2f5a3f', red: '#9e2b25', sky: '#cfe0ea', mustard: '#e4b85a' };

// ---------- 작은 그리기 도우미 ----------
const fillAttr = (f) => {
  if (!f) return 'fill="none"';
  if (f === 'paper') return 'style="fill:var(--paper,#fffdf6)"';
  return `fill="url(#h-${f})"`;
};
const P = (d, s = 'ink', f, w = 2.6) =>
  `<path class="s" pathLength="1" d="${d}" stroke="${COLORS[s]}" ${fillAttr(f)} stroke-width="${w}"/>`;
const CI = (cx, cy, r, s = 'ink', f, w = 2.6) =>
  `<circle class="s" pathLength="1" cx="${cx}" cy="${cy}" r="${r}" stroke="${COLORS[s]}" ${fillAttr(f)} stroke-width="${w}"/>`;
const EL = (cx, cy, rx, ry, s = 'ink', f, w = 2.6) =>
  `<ellipse class="s" pathLength="1" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" stroke="${COLORS[s]}" ${fillAttr(f)} stroke-width="${w}"/>`;
const D = (cx, cy, r, col = 'ink') =>
  `<circle class="f" cx="${cx}" cy="${cy}" r="${r}" fill="${COLORS[col]}"/>`;

const r1 = (n) => Math.round(n * 10) / 10;
function star(cx, cy, R, r, n = 5, rot = -90) {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const rad = ((rot + (i * 180) / n) * Math.PI) / 180;
    const rr = i % 2 === 0 ? R : r;
    d += (i ? 'L' : 'M') + r1(cx + rr * Math.cos(rad)) + ' ' + r1(cy + rr * Math.sin(rad)) + ' ';
  }
  return d + 'Z';
}
const heart = (cx, cy, s) =>
  `M${cx} ${cy + s * 0.9} C${cx - s * 1.6} ${cy - s * 0.2} ${cx - s * 0.6} ${cy - s * 1.3} ${cx} ${cy - s * 0.4} ` +
  `C${cx + s * 0.6} ${cy - s * 1.3} ${cx + s * 1.6} ${cy - s * 0.2} ${cx} ${cy + s * 0.9} Z`;
const flake = (x, y, s) =>
  `M${x - s} ${y} H${x + s} M${r1(x - s * 0.7)} ${r1(y - s * 0.7)} L${r1(x + s * 0.7)} ${r1(y + s * 0.7)} ` +
  `M${r1(x - s * 0.7)} ${r1(y + s * 0.7)} L${r1(x + s * 0.7)} ${r1(y - s * 0.7)}`;
const spark = (x, y, s) => `M${x} ${y - s} V${y + s} M${x - s} ${y} H${x + s}`;

function flower(cx, cy, col, size = 1) {
  let out = '';
  for (let k = 0; k < 5; k++) {
    const a = ((k * 72 - 90) * Math.PI) / 180;
    out += CI(r1(cx + Math.cos(a) * 13 * size), r1(cy + Math.sin(a) * 13 * size), r1(9 * size), 'ink', col, 2.2);
  }
  return out + CI(cx, cy, r1(6 * size), 'orange', 'yellow', 2);
}

function fluff(cx, cy, rx, ry, n) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([r1(cx + rx * Math.cos(a)), r1(cy + ry * Math.sin(a))]);
  }
  let d = `M${pts[0][0]} ${pts[0][1]} `;
  for (let i = 1; i <= n; i++) {
    const [x, y] = pts[i % n];
    const [px, py] = pts[i - 1];
    const chord = Math.hypot(x - px, y - py);
    d += `A${r1(chord * 0.62)} ${r1(chord * 0.62)} 0 0 1 ${x} ${y} `;
  }
  return d + 'Z';
}

function bird(col) {
  return (
    P('M92 142 L70 134 L78 150 Z', col, col, 2) +
    P('M90 140 Q88 108 120 106 Q124 86 142 88 Q158 92 154 110 Q150 122 146 128 Q150 156 118 160 Q96 160 90 140 Z', col, col) +
    P('M155 99 L170 104 L155 109', 'orange', 'orange', 2) +
    D(145, 99, 2.8) +
    P('M102 132 Q118 124 134 140', col, null, 2.2) +
    P('M114 159 L112 168 M128 157 L128 166', 'orange', null, 2.2)
  );
}

// ---------- 그림들 ----------
const DRAW = {
  snowman: () =>
    P('M40 216 Q160 206 280 216', 'blue', null, 2) +
    CI(160, 168, 50) +
    CI(160, 88, 30) +
    P('M138 58 V30 Q160 26 182 30 V58', 'blue', 'blue') +
    P('M118 58 H202', 'blue', null, 3.2) +
    D(150, 84, 2.8) + D(170, 84, 2.8) +
    P('M160 92 L184 97 L160 100 Z', 'orange', 'orange', 2) +
    P('M150 104 Q160 110 170 104', 'ink', null, 2) +
    P('M131 112 Q160 126 189 112 L190 123 Q160 138 130 123 Z', 'red', 'red') +
    P('M174 124 L178 156 L190 153 L184 121', 'red', 'red', 2.2) +
    D(160, 150, 3.6, 'green') + D(160, 171, 3.6, 'green') + D(160, 192, 3.6, 'green') +
    P('M114 150 L76 122 M88 131 L84 112 M88 131 L68 134', 'brown') +
    P('M206 150 L244 124 M232 132 L238 114 M232 132 L252 136', 'brown') +
    P(flake(58, 58, 7) + flake(262, 50, 6) + flake(272, 178, 5) + flake(46, 186, 5) + flake(234, 84, 4), 'blue', null, 2),

  tree: () =>
    P('M60 214 H260', 'ink', null, 1.6) +
    P('M150 188 V214 H170 V188', 'brown', 'brown') +
    P('M160 36 L114 96 H136 L98 146 H124 L82 190 H238 L196 146 H222 L184 96 H206 Z', 'green', 'green') +
    P('M128 104 Q160 120 194 100', 'yellow', null, 2.2) +
    P('M112 156 Q160 176 212 152', 'yellow', null, 2.2) +
    CI(140, 124, 6, 'red', 'red', 2) + CI(180, 112, 5, 'blue', 'blue', 2) + CI(128, 170, 6, 'yellow', 'yellow', 2) +
    CI(196, 168, 6, 'red', 'red', 2) + CI(162, 146, 5, 'blue', 'blue', 2) + CI(162, 80, 5, 'red', 'red', 2) +
    P(star(160, 32, 17, 7.5), 'orange', 'yellow', 2.2) +
    P('M206 214 V196 H238 V214 M222 196 V214', 'red', 'red', 2) +
    P(spark(62, 60, 6) + spark(262, 70, 7) + spark(250, 150, 4), 'yellow', null, 2.2),

  teacup: () =>
    EL(160, 186, 100, 22) +
    P('M98 96 Q98 168 160 172 Q222 168 222 96') +
    EL(160, 96, 62, 14) +
    EL(160, 97, 52, 9, 'brown', 'brown', 2) +
    P('M220 112 Q254 110 252 134 Q250 156 212 150') +
    P('M102 130 Q160 152 218 130', 'green', null, 6) +
    P('M138 76 Q128 62 138 50 Q148 38 138 24', 'gray', null, 2.2) +
    P('M162 72 Q152 58 162 46 Q172 34 162 20', 'gray', null, 2.2) +
    P('M186 76 Q176 62 186 50 Q196 38 186 26', 'gray', null, 2.2) +
    P(heart(254, 52, 7), 'red', 'red', 2),

  dog: () =>
    P('M60 208 H262', 'ink', null, 1.6) +
    P('M224 116 Q252 96 246 68', 'orange', null, 4.5) +
    P('M116 156 L114 202 M132 158 L132 204 M200 158 L202 202 M216 154 L219 200', 'orange', null, 5) +
    P('M104 118 Q102 100 124 100 L206 100 Q228 102 226 124 L224 150 Q222 162 208 162 L122 162 Q104 160 104 146 Z', 'orange', 'orange') +
    P('M110 104 Q118 120 112 134', 'red', null, 5) +
    EL(92, 96, 32, 28, 'orange', 'orange') +
    P('M68 78 Q52 98 62 120 Q76 110 76 84 Z', 'brown', 'brown') +
    P('M116 78 Q132 98 122 120 Q108 110 108 84 Z', 'brown', 'brown') +
    D(82, 92, 3.2) + D(102, 92, 3.2) + D(92, 104, 4.4) +
    P('M84 111 Q92 117 92 108 Q92 117 100 111', 'ink', null, 2) +
    P('M89 115 Q92 125 96 115', 'red', 'red', 1.8),

  cat: () =>
    P('M70 206 H250', 'ink', null, 1.6) +
    P('M196 198 Q254 200 246 158 Q243 138 226 136', 'orange', null, 3.2) +
    P('M118 204 Q104 156 132 126 Q160 110 188 126 Q216 156 202 204 Z', 'orange', 'yellow') +
    P('M134 80 L136 50 L154 68', 'orange', 'yellow') +
    P('M166 68 L184 50 L186 80', 'orange', 'yellow') +
    CI(160, 96, 32, 'orange', 'yellow') +
    P('M143 96 Q149 102 155 96 M165 96 Q171 102 177 96', 'ink', null, 2.2) +
    P('M157 106 L163 106 L160 110 Z', 'pink', 'pink', 1.6) +
    P('M154 114 Q160 118 166 114', 'ink', null, 1.8) +
    P('M132 106 L110 102 M132 112 L110 116 M188 106 L210 102 M188 112 L210 116', 'ink', null, 1.4) +
    P('M140 204 Q146 196 152 204 M168 204 Q174 196 180 204', 'ink', null, 2) +
    P(heart(240, 70, 7), 'pink', 'pink', 2),

  sun: () => {
    let tips = '';
    for (let i = 0; i < 12; i++) {
      const a = ((-90 + i * 30) * Math.PI) / 180;
      tips += D(r1(160 + 94 * Math.cos(a)), r1(120 + 94 * Math.sin(a)), 3.4);
    }
    return (
      P(star(160, 120, 90, 56, 12), 'blue', null, 2.4) + tips +
      CI(160, 120, 50, 'orange', 'yellow') +
      P('M138 112 Q145 119 152 112 M168 112 Q175 119 182 112', 'ink', null, 2.2) +
      P('M146 134 Q160 145 174 134', 'ink', null, 2.2) +
      CI(134, 128, 5, 'pink', 'pink', 1) + CI(186, 128, 5, 'pink', 'pink', 1)
    );
  },

  sunrise: () => {
    let rays = '';
    for (let i = 0; i < 7; i++) {
      const a = ((-165 + i * 25) * Math.PI) / 180;
      rays += `M${r1(160 + 64 * Math.cos(a))} ${r1(168 + 64 * Math.sin(a))} L${r1(160 + 86 * Math.cos(a))} ${r1(168 + 86 * Math.sin(a))} `;
    }
    return (
      P(rays, 'orange', null, 3) +
      CI(160, 168, 52, 'red', 'red') +
      `<path class="f" d="M-4 184 Q90 152 160 170 Q235 188 324 162 V244 H-4 Z" style="fill:var(--paper,#fffdf6)"/>` +
      P('M0 184 Q90 152 160 170 Q235 188 320 162', 'green', null, 2.6) +
      P('M0 210 Q120 190 200 204 Q260 214 320 198', 'green', null, 2) +
      P('M64 70 Q72 62 80 70 Q88 62 96 70', 'ink', null, 2) +
      P('M222 52 Q228 46 234 52 Q240 46 246 52', 'ink', null, 2) +
      P('M250 80 Q255 75 260 80 Q265 75 270 80', 'ink', null, 1.8)
    );
  },

  flowers: () =>
    P('M110 216 Q104 150 92 96', 'green') +
    P('M164 216 Q170 140 196 76', 'green') +
    P('M216 216 Q228 170 248 134', 'green') +
    P('M106 172 Q82 162 78 142 Q100 146 106 172 Z', 'green', 'green', 2) +
    P('M168 160 Q192 150 198 128 Q174 134 168 160 Z', 'green', 'green', 2) +
    P('M223 192 Q247 192 257 174 Q233 172 223 192 Z', 'green', 'green', 2) +
    flower(92, 84, 'pink') + flower(196, 64, 'blue', 1.05) + flower(248, 124, 'yellow', 0.85) +
    P('M60 216 H270', 'ink', null, 1.6),

  book: () =>
    P('M22 182 Q52 172 84 176 M236 176 Q268 172 298 182', 'green', null, 2) +
    P('M110 178 Q114 138 148 126 M210 178 Q206 138 172 126') +
    CI(160, 98, 26) +
    P('M140 84 V94 Q160 102 180 94 V84', 'blue', 'blue', 2) +
    P('M124 78 L160 64 L196 78 L160 92 Z', 'blue', 'blue', 2.2) +
    P('M196 78 V98', 'yellow', null, 2) + D(196, 101, 3.2, 'yellow') +
    D(151, 104, 2.4) + D(169, 104, 2.4) +
    P('M154 113 Q160 117 166 113', 'ink', null, 2) +
    P('M132 130 L160 142 L188 130 L172 124 L160 132 L148 124 Z', 'green', 'green', 2) +
    P('M90 172 Q125 158 160 174 V216 Q125 202 90 214 Z', 'ink', 'paper') +
    P('M160 174 Q195 158 230 172 V214 Q195 202 160 216 Z', 'ink', 'paper') +
    P('M86 176 V218 Q125 206 160 220 Q195 206 234 218 V176', 'blue', null, 2.4) +
    P('M102 182 Q125 174 148 184 M102 192 Q125 184 148 194 M102 202 Q125 194 148 204', 'gray', null, 1.4) +
    P('M172 184 Q195 174 218 182 M172 194 Q195 184 218 192 M172 204 Q195 194 218 202', 'gray', null, 1.4) +
    CI(90, 192, 8, 'ink', 'paper', 2) + CI(230, 192, 8, 'ink', 'paper', 2) +
    P(spark(56, 60, 6) + spark(268, 64, 5), 'yellow', null, 2.2),

  house: () =>
    P('M60 206 Q160 200 260 206', 'green', null, 2.2) +
    P('M194 92 V58 H212 V106') +
    P('M203 50 Q194 40 204 32 Q214 24 204 14', 'gray', null, 2) +
    P('M98 118 V204 H222 V118') +
    P('M84 122 L160 62 L236 122 Z', 'brown', 'brown') +
    P('M146 204 V168 Q160 150 174 168 V204', 'blue', 'blue', 2.4) + D(168, 188, 2.2) +
    P('M110 138 H136 V162 H110 Z M123 138 V162 M110 150 H136', 'ink', 'yellow', 2) +
    P('M184 138 H210 V162 H184 Z M197 138 V162 M184 150 H210', 'ink', 'yellow', 2) +
    P('M226 204 Q228 186 242 190 Q256 184 260 204', 'green', 'green', 2) +
    P(heart(258, 58, 8), 'red', 'red', 2) + P(heart(62, 84, 5), 'pink', 'pink', 1.8),

  bicycle: () => {
    let spokes = '';
    for (const cx of [92, 228]) {
      for (let i = 0; i < 8; i++) {
        const a = (i * 45 * Math.PI) / 180;
        spokes += `M${cx} 166 L${r1(cx + 40 * Math.cos(a))} ${r1(166 + 40 * Math.sin(a))} `;
      }
    }
    return (
      P('M24 210 H296', 'ink', null, 1.4) +
      P(spokes, 'gray', null, 1.2) +
      CI(92, 166, 42, 'blue') + CI(228, 166, 42, 'blue') +
      P('M92 166 L150 166 L136 116 Z') +
      P('M136 116 L210 112 L150 166') +
      P('M210 112 L228 166') +
      P('M136 116 L133 108') +
      P('M124 106 H150', 'brown', null, 5) +
      P('M206 100 L210 112 M198 98 Q208 92 222 98', 'brown', null, 3) +
      CI(150, 166, 7, 'ink', null, 2) +
      P('M150 166 L160 180 M154 182 H168', 'ink', null, 2.4) +
      P('M214 94 H246 L241 116 H219 Z', 'brown', 'brown', 2) +
      flower(222, 84, 'pink', 0.42) + flower(238, 80, 'yellow', 0.42)
    );
  },

  birds: () =>
    P('M26 172 Q160 152 300 178', 'brown', null, 4) +
    P('M262 172 Q272 152 290 154 Q282 172 262 172 Z', 'green', 'green', 2) +
    P('M58 168 Q52 150 36 148 Q42 166 58 168 Z', 'green', 'green', 2) +
    `<g transform="translate(-14,0)">${bird('blue')}</g>` +
    `<g transform="translate(334,0) scale(-1,1)">${bird('yellow')}</g>` +
    P(heart(160, 70, 9), 'red', 'red', 2),

  gift: () =>
    P('M60 210 H260', 'ink', null, 1.6) +
    P('M106 122 V206 H214 V122', 'red', 'red') +
    P('M96 98 H224 V122 H96 Z', 'red', 'red') +
    P('M150 98 H170 V206 H150 Z', 'green', 'green', 2) +
    P('M160 98 Q124 64 136 58 Q150 54 160 98 Q170 54 184 58 Q196 64 160 98 Z', 'green', 'green', 2.4) +
    P('M214 140 L246 150 L240 168 L208 158 Z', 'ink', 'paper', 2) +
    P(heart(228, 155, 4), 'red', 'red', 1.6) +
    P(spark(68, 80, 7) + spark(252, 70, 6) + spark(262, 190, 4) + spark(62, 164, 5), 'yellow', null, 2.2),

  cake: () => {
    let candles = '';
    for (const x of [140, 160, 180]) {
      candles += P(`M${x - 4} 112 V84 H${x + 4} V112`, 'blue', 'blue', 2);
      candles += P(`M${x} 66 Q${x + 6} 74 ${x} 80 Q${x - 6} 74 ${x} 66 Z`, 'orange', 'yellow', 2);
    }
    return (
      EL(160, 206, 94, 12) +
      P('M98 150 H222 V202 H98 Z', 'ink', 'pink') +
      P('M98 150 Q108 164 118 150 Q128 164 138 150 Q148 164 158 150 Q168 164 178 150 Q188 164 198 150 Q208 164 222 150', 'ink', null, 2.2) +
      P('M124 112 H196 V150 H124 Z', 'ink', 'yellow') +
      candles +
      D(116, 182, 3.4, 'red') + D(146, 188, 3.4, 'red') + D(176, 182, 3.4, 'red') + D(206, 188, 3.4, 'red') +
      P('M60 70 L68 78 M252 60 L246 70 M262 120 L272 116 M50 130 L58 126', 'purple', null, 2.4) +
      P(spark(84, 104, 5) + spark(240, 96, 5), 'yellow', null, 2.2)
    );
  },

  star: () =>
    P('M132 130 Q86 152 40 178', 'blue', null, 2.2) +
    P('M140 142 Q90 172 50 212', 'yellow', null, 2.6) +
    P('M152 154 Q112 188 88 222', 'orange', null, 2.2) +
    P(star(192, 100, 64, 29, 5, -80), 'orange', 'yellow') +
    P('M176 98 Q181 104 186 98 M196 98 Q201 104 206 98', 'ink', null, 2.2) +
    P('M184 112 Q191 119 198 112', 'ink', null, 2.2) +
    CI(172, 108, 4, 'pink', 'pink', 1) + CI(210, 108, 4, 'pink', 'pink', 1) +
    P(spark(70, 60, 7) + spark(272, 190, 6) + spark(262, 36, 5) + spark(110, 90, 4), 'blue', null, 2.2),

  moon: () =>
    P('M58 202 Q58 182 80 184 Q88 166 110 174 Q128 166 136 184 Q154 184 152 202 Z', 'gray', 'paper', 2.2) +
    P('M196 40 A78 78 0 1 0 214 190 A90 90 0 0 1 196 40 Z', 'orange', 'yellow') +
    P('M126 104 Q133 111 140 104', 'ink', null, 2.2) +
    P('M130 128 Q138 134 147 126', 'ink', null, 2.2) +
    P(star(252, 70, 12, 5) + star(78, 58, 9, 4) + star(272, 168, 8, 3.5), 'orange', 'yellow', 2) +
    P('M226 112 H240 L226 126 H240 M250 92 H260 L250 102 H260', 'blue', null, 2),

  sheep: () =>
    P('M56 216 H284', 'green', null, 2) +
    P('M68 216 L72 206 L76 216 M252 216 L256 206 L260 216', 'green', null, 2) +
    P('M134 176 V212 M154 180 V214 M192 180 V214 M212 176 V210', 'ink', null, 5) +
    P('M236 128 Q252 122 250 138 Q244 146 236 140', 'ink', 'paper', 2) +
    P(fluff(174, 140, 70, 44, 15), 'ink', 'paper') +
    P('M120 138 Q130 152 126 168', 'red', null, 6) +
    P('M88 106 Q70 102 66 114 Q78 118 90 114', 'ink', 'gray', 2) +
    P('M120 104 Q134 94 142 104 Q132 112 122 112', 'ink', 'gray', 2) +
    EL(104, 122, 20, 26, 'ink', 'paper') +
    EL(104, 122, 20, 26, 'ink', 'gray') +
    P('M90 102 Q96 90 104 98 Q110 88 118 100', 'ink', 'paper', 2) +
    D(97, 120, 2.6) + D(111, 120, 2.6) +
    P('M100 136 Q104 140 108 136', 'ink', null, 2) +
    P(spark(244, 52, 6) + spark(70, 56, 5), 'yellow', null, 2.2),

  butterfly: () =>
    P('M156 112 Q120 50 86 70 Q60 92 100 118 Q58 140 84 176 Q114 196 156 132 Z', 'ink', 'purple') +
    P('M164 112 Q200 50 234 70 Q260 92 220 118 Q262 140 236 176 Q206 196 164 132 Z', 'ink', 'purple') +
    CI(112, 96, 8, 'ink', 'yellow', 2) + CI(208, 96, 8, 'ink', 'yellow', 2) +
    CI(116, 154, 6, 'ink', 'pink', 2) + CI(204, 154, 6, 'ink', 'pink', 2) +
    EL(160, 124, 7, 34, 'blue', 'blue') +
    P('M157 92 Q148 70 140 62 M163 92 Q172 70 180 62', 'blue', null, 2) +
    D(140, 62, 3.6, 'blue') + D(180, 62, 3.6, 'blue'),
};

// 테마 정의: 키워드(부분 일치)로 점수 매김
export const THEMES = [
  { id: 'snowman', name: '눈사람', kw: ['눈사람', '눈이', '눈 오', '눈오', '첫눈', '함박', '겨울', '추워', '춥', '추위', '연말', '송년', '12월', '눈 내'] },
  { id: 'tree', name: '트리', kw: ['크리스마스', '메리', '성탄', '산타', '트리', '캐럴', '캐롤', 'christmas', 'merry'] },
  { id: 'sheep', name: '양 (2027)', kw: ['새해', '2027', '복 많이', '복많이', '신년', '양띠', '정미년', '해피뉴이어', 'new year', '설날', '새 해'] },
  { id: 'sunrise', name: '해돋이', kw: ['해돋이', '일출', '시작', '출발', '희망', '첫날', '새출발', '밝은 미래', '도전'] },
  { id: 'sun', name: '햇님', kw: ['햇살', '햇빛', '밝', '웃', '행복', '기쁨', '미소', '반짝', '즐거'] },
  { id: 'teacup', name: '찻잔', kw: ['커피', '차 한', '한잔', '한 잔', '카페', '따뜻', '따듯', '온기', '밥 한', '밥한', '수다', '이야기', '만나요', '만나자', '보자'] },
  { id: 'dog', name: '강아지', kw: ['강아지', '멍멍', '댕댕', '산책', '반려', '퍼피', '멍뭉'] },
  { id: 'cat', name: '고양이', kw: ['고양이', '냥', '야옹', '집사'] },
  { id: 'flowers', name: '꽃', kw: ['꽃', '축하', '봄', '피어', '활짝', '합격', '취업', '승진', '결혼', '꽃길'] },
  { id: 'book', name: '책 읽는 사람', kw: ['교수', '선생', '스승', '가르침', '가르쳐', '수업', '연구', '논문', '공부', '책을', '책 읽', '독서', '학기', '졸업', '지도', '강의', '배움', '배웠', '학교', '연구실'] },
  { id: 'house', name: '우리 집', kw: ['가족', '엄마', '아빠', '어머니', '아버지', '부모', '할머니', '할아버지', '언니', '오빠', '누나', '동생', '고향', '식구', '효도', '우리 집', '집에'] },
  { id: 'bicycle', name: '자전거', kw: ['여행', '달리', '달려', '앞으로', '운동', '자전거', '떠나', '놀러'] },
  { id: 'birds', name: '두 마리 새', kw: ['친구', '우정', '친해', '동기', '함께', '같이', '곁에', '짝꿍', '베프', '동료', '우리'] },
  { id: 'gift', name: '선물', kw: ['감사', '고마', '고맙', '선물', '덕분', '은혜', '감동'] },
  { id: 'cake', name: '케이크', kw: ['생일', '케이크', '케익', '파티', '기념일', '생신', '축하해'] },
  { id: 'star', name: '별', kw: ['소원', '꿈', '행운', '별빛', '별처럼', '별이', '응원', '화이팅', '파이팅', '힘내', '이루', '빛나'] },
  { id: 'moon', name: '달', kw: ['잘 자', '잘자', '푹 쉬', '쉬어', '휴식', '밤', '고생', '수고', '피곤', '편안', '건강 챙', '쉬세요'] },
  { id: 'butterfly', name: '나비', kw: ['설레', '설렘', '변화', '새로운', '나비', '두근', '사랑', '좋아해'] },
];
export const THEME_IDS = THEMES.map((t) => t.id);
export const themeName = (id) => (THEMES.find((t) => t.id === id) || THEMES[0]).name;

const CATEGORY_BIAS = { prof: 'book', family: 'house', friend: 'birds', colleague: 'teacup' };

export function detectTheme(text = '', category = '') {
  const s = text.toLowerCase();
  let best = null;
  for (const t of THEMES) {
    let score = 0;
    let last = -1;
    for (const k of t.kw) {
      let idx = s.indexOf(k);
      while (idx !== -1) {
        score += 1;
        last = Math.max(last, idx);
        idx = s.indexOf(k, idx + k.length);
      }
    }
    if (CATEGORY_BIAS[category] === t.id) score += 0.6;
    if (score > 0 && (!best || score > best.score || (score === best.score && last > best.last))) {
      best = { id: t.id, score, last };
    }
  }
  return best ? best.id : 'snowman';
}

export function detectSprinkle(text = '', theme) {
  if (/사랑|고마|감사|고맙|좋아/.test(text) && !['gift', 'house', 'birds'].includes(theme)) return 'hearts';
  if (/축하|새해|행운|반짝|별|소원/.test(text) && !['star', 'gift', 'cake', 'tree'].includes(theme)) return 'sparkles';
  if (/눈|겨울|크리스마스|추워|춥/.test(text) && !['snowman', 'tree'].includes(theme)) return 'flakes';
  return '';
}

function sprinkleMarkup(kind) {
  if (kind === 'hearts') return P(heart(26, 30, 6) + heart(298, 214, 5), 'red', 'red', 1.8);
  if (kind === 'sparkles') return P(spark(24, 28, 6) + spark(298, 30, 5) + spark(300, 212, 4), 'yellow', null, 2.2);
  if (kind === 'flakes') return P(flake(24, 28, 6) + flake(298, 26, 5) + flake(300, 214, 4), 'blue', null, 1.8);
  return '';
}

export function renderIll(id, { sprinkle = '', animate = false } = {}) {
  const fn = DRAW[id] || DRAW.snowman;
  const inner = fn() + sprinkleMarkup(sprinkle);
  return (
    `<svg class="ill${animate ? ' draw' : ''}" viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">` +
    `<g filter="url(#wob)">${inner}</g>` +
    `<g filter="url(#wob2)" opacity=".32" transform="translate(.9 .7)">${inner}</g>` +
    `</svg>`
  );
}

// 헤더용 작은 우체통
export function mailboxIcon() {
  return `<svg viewBox="0 0 40 56" aria-hidden="true"><rect x="6" y="10" width="28" height="44" rx="2" fill="#b8322a"/>
    <path d="M3 16 Q3 4 12 4 H28 Q37 4 37 16 V18 H3 Z" fill="#b8322a"/><rect x="11" y="20" width="18" height="4" fill="#2a1410"/>
    <rect x="13" y="30" width="14" height="14" fill="#f3ead6"/><text x="20" y="14" text-anchor="middle" font-size="6" fill="#f2d58a" font-family="serif">POST</text></svg>`;
}

// 문서에 한 번만 필터/패턴을 심어둡니다.
export function installDefs() {
  if (document.getElementById('crayon-defs')) return;
  const pats = Object.entries(COLORS)
    .map(([name, col], i) => {
      const rot = 32 + (i % 4) * 9;
      return `<pattern id="h-${name}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(${rot})">
        <rect width="5" height="5" fill="${col}" fill-opacity=".16"/>
        <line x1="0" y1="2.5" x2="5" y2="2.5" stroke="${col}" stroke-width="2.1" stroke-opacity=".85"/></pattern>`;
    })
    .join('');
  const grain = (id, seed, wseed) => `
    <filter id="${id}" x="-6%" y="-6%" width="112%" height="112%">
      <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="2" seed="${wseed}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="3.6" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="1" seed="${seed}" result="g"/>
      <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.5 0 0 0 1.55" result="gm"/>
      <feComposite in="d" in2="gm" operator="in"/>
    </filter>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('id', 'crayon-defs');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden');
  svg.innerHTML = `<defs>${pats}${grain('wob', 8, 3)}${grain('wob2', 21, 11)}</defs>`;
  document.body.prepend(svg);
}

/* ==========================================================
   AI가 그린 그림 (모양 목록) 렌더링
   ========================================================== */
const SHAPE_TYPES = new Set(['path', 'circle', 'ellipse', 'rect']);
const PATH_RE = /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s-]+$/;
const num = (v) => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 2000 ? Math.round(v * 10) / 10 : null);

export function cleanShape(o) {
  if (!o || typeof o !== 'object' || !SHAPE_TYPES.has(o.t)) return null;
  const col = (c) => (typeof c === 'string' && COLORS[c] ? c : null);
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

export function cleanArt(a) {
  if (!a || typeof a !== 'object' || !Array.isArray(a.shapes)) return null;
  const shapes = a.shapes.slice(0, 260).map(cleanShape).filter(Boolean);
  if (shapes.length < 2) return null;
  return {
    title: typeof a.title === 'string' ? a.title.slice(0, 40) : '',
    bg: Object.prototype.hasOwnProperty.call(BGS, a.bg) ? a.bg : 'cream',
    shapes,
  };
}

export function shapeMarkup(sh) {
  if (sh.tr) {
    const [x, y, sc, flip] = sh.tr;
    const inner = shapeMarkup({ ...sh, tr: null, w: Math.round((sh.w / sc) * 100) / 100 });
    return `<g transform="translate(${x} ${y}) scale(${flip ? -sc : sc} ${sc})">${inner}</g>`;
  }
  const stroke = sh.s ? `stroke="${COLORS[sh.s]}" stroke-width="${sh.w}"` : 'stroke="none"';
  const fill = sh.f ? (sh.fs === 'hatch' ? `fill="url(#h-${sh.f})"` : `fill="${COLORS[sh.f]}"`) : 'fill="none"';
  const cls = sh.s ? 'class="s" pathLength="1"' : 'class="f"';
  const a = `${cls} ${stroke} ${fill}`;
  if (sh.t === 'path') return `<path ${a} d="${sh.d}"/>`;
  if (sh.t === 'circle') return `<circle ${a} cx="${sh.cx}" cy="${sh.cy}" r="${sh.r}"/>`;
  if (sh.t === 'ellipse') return `<ellipse ${a} cx="${sh.cx}" cy="${sh.cy}" rx="${sh.rx}" ry="${sh.ry}"/>`;
  return `<rect ${a} x="${sh.x}" y="${sh.y}" width="${sh.width}" height="${sh.height}"${sh.rx != null ? ` rx="${sh.rx}"` : ''}/>`;
}
const bgMarkup = (bg) => (BGS[bg] ? `<rect class="f" x="2" y="2" width="316" height="236" rx="3" fill="${BGS[bg]}"/>` : '');

export function renderArt(art, { animate = false } = {}) {
  const inner = bgMarkup(art.bg) + art.shapes.map(shapeMarkup).join('');
  return (
    `<svg class="ill${animate ? ' draw' : ''}" viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">` +
    `<g filter="url(#wob)">${inner}</g>` +
    `<g filter="url(#wob2)" opacity=".3" transform="translate(1 .8)">${inner}</g></svg>`
  );
}

// 카드에 맞는 그림: AI 그림이 있으면 그것, 없으면 기본 그림
export function renderCardArt(card, opts = {}) {
  const art = card.art && cleanArt(card.art);
  return art ? renderArt(art, opts) : renderIll(card.theme, { ...opts, sprinkle: card.sprinkle });
}

// 스트리밍으로 한 획씩 추가되는 SVG
export function createLiveArt() {
  const wrap = document.createElement('div');
  wrap.innerHTML = `<svg class="ill draw live" viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g filter="url(#wob)"></g><g filter="url(#wob2)" opacity=".3" transform="translate(1 .8)"></g></svg>`;
  const svg = wrap.firstElementChild;
  const [g1, g2] = svg.querySelectorAll('g');
  return {
    svg,
    setBg(bg) { const m = bgMarkup(bg); if (m) { g1.insertAdjacentHTML('afterbegin', m); g2.insertAdjacentHTML('afterbegin', m); } },
    add(sh) { const m = shapeMarkup(sh); g1.insertAdjacentHTML('beforeend', m); g2.insertAdjacentHTML('beforeend', m); },
  };
}

/* ==========================================================
   빈티지 우체통 / 소인
   ========================================================== */
export function postboxSVG() {
  return `<svg class="postbox-svg" viewBox="0 0 300 480" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="pb-body" x1="0" x2="1"><stop offset="0" stop-color="#8f1d17"/><stop offset=".18" stop-color="#c3322a"/><stop offset=".55" stop-color="#b52a22"/><stop offset="1" stop-color="#7e1812"/></linearGradient>
    <linearGradient id="pb-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2d58a"/><stop offset="1" stop-color="#b88a2c"/></linearGradient>
  </defs>
  <ellipse cx="150" cy="466" rx="128" ry="10" fill="rgba(0,0,0,.25)"/>
  <rect x="34" y="54" width="232" height="404" rx="10" fill="url(#pb-body)" stroke="#5e120e" stroke-width="3"/>
  <path d="M22 92 Q22 34 70 30 H230 Q278 34 278 92 V100 H22 Z" fill="url(#pb-body)" stroke="#5e120e" stroke-width="3"/>
  <text x="150" y="80" text-anchor="middle" font-family="'IM Fell English SC', Georgia, serif" font-size="34" letter-spacing="6" fill="url(#pb-gold)" stroke="#6e4c12" stroke-width=".6">POST</text>
  <path d="M50 118 H250 L242 106 H58 Z" fill="#7a1611"/>
  <rect x="56" y="118" width="188" height="44" rx="5" fill="#a3241d" stroke="#5e120e" stroke-width="2.5"/>
  <rect x="70" y="130" width="160" height="18" rx="3" fill="#1b0d0a"/>
  <text x="150" y="182" text-anchor="middle" font-family="'Gowun Batang', serif" font-size="13" letter-spacing="8" fill="#f2d58a" opacity=".85">연 말 우 체 국</text>
  <rect x="62" y="196" width="176" height="232" rx="5" fill="none" stroke="#6e150f" stroke-width="4"/>
  <rect x="72" y="206" width="156" height="212" rx="3" fill="none" stroke="#d24a3f" stroke-width="1.5" opacity=".55"/>
  <rect x="104" y="238" width="92" height="118" fill="#f3ead6" stroke="#6e150f" stroke-width="3"/>
  <g font-family="'Gowun Batang', serif" fill="#3b2a20" text-anchor="middle">
    <text x="150" y="258" font-size="10.5" font-weight="700">수거 시간</text>
    <line x1="114" y1="265" x2="186" y2="265" stroke="#3b2a20" stroke-width=".8"/>
    <text x="150" y="282" font-size="9">평일</text><text x="150" y="296" font-size="12" font-weight="700">오후 4:00</text>
    <text x="150" y="315" font-size="9">토요일</text><text x="150" y="329" font-size="12" font-weight="700">정오</text>
    <text x="150" y="348" font-size="7">LAST COLLECTION · 2026</text>
  </g>
  <circle cx="86" cy="300" r="5" fill="url(#pb-gold)" stroke="#6e4c12"/>
  <path d="M86 305 v26 m0 0 l6 4 m-6 4 l6 4" stroke="#c9a14a" stroke-width="2.2" fill="none"/>
  <circle cx="50" cy="110" r="3" fill="#5e120e"/><circle cx="250" cy="110" r="3" fill="#5e120e"/>
  <circle cx="50" cy="440" r="3" fill="#5e120e"/><circle cx="250" cy="440" r="3" fill="#5e120e"/>
  <path d="M46 120 V440" stroke="#fff" stroke-opacity=".18" stroke-width="6" stroke-linecap="round"/>
  <path d="M36 46 Q60 36 90 35" stroke="#fff" stroke-opacity=".22" stroke-width="4" fill="none" stroke-linecap="round"/>
</svg>`;
}

let pmId = 0;
export function postmarkSVG(dateText) {
  const id = `pm${++pmId}`;
  return `<svg class="postmark" viewBox="0 0 190 100" aria-hidden="true">
    <defs><path id="${id}" d="M50 50 m-34 0 a34 34 0 1 1 68 0 a34 34 0 1 1 -68 0"/></defs>
    <g fill="none" stroke="currentColor" stroke-width="1.6">
      <circle cx="50" cy="50" r="42"/><circle cx="50" cy="50" r="26"/>
      <path d="M96 30 Q112 24 128 30 T160 30 T188 30 M96 44 Q112 38 128 44 T160 44 T188 44 M96 58 Q112 52 128 58 T160 58 T188 58 M96 72 Q112 66 128 72 T160 72 T188 72"/>
    </g>
    <text font-size="8.5" letter-spacing="1.5" fill="currentColor" font-family="'IM Fell English SC', serif"><textPath href="#${id}">YEAR-END POST OFFICE · 연말우체국 ·</textPath></text>
    <text x="50" y="47" text-anchor="middle" font-size="9" fill="currentColor" font-family="'IM Fell English SC', serif">${dateText.split(' ')[0]}</text>
    <text x="50" y="59" text-anchor="middle" font-size="9" fill="currentColor" font-family="'IM Fell English SC', serif">${dateText.split(' ')[1] || ''}</text>
  </svg>`;
}
