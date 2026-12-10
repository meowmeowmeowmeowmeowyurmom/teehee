/* Shift & Stop UI. Model lives in logic.js; this file draws, reads input and teaches. */
(() => {
'use strict';
const L = BikeLogic, B = L.BIKE;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const f1 = n => (Math.round(n * 10) / 10).toString();
const clamp = L.clamp;
const RA = { x: 230, y: 360 }, FA = { x: 672, y: 360 }, BB = { x: 412, y: 391 }, WR = 150;
const PX_PER_TOOTH = 0.889;           // 12.7 mm pitch at 0.44 px per mm
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- SVG construction ---------- */
function wheel(id, c) {
  let spokes = '';
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; spokes += `<line x1="${f1(Math.cos(a) * 14)}" y1="${f1(Math.sin(a) * 14)}" x2="${f1(Math.cos(a) * 140)}" y2="${f1(Math.sin(a) * 140)}" stroke="#4d6169" stroke-width="1"/>`; }
  return `<g id="${id}" transform="translate(${c.x} ${c.y})"><g class="spin">
    <g class="hit" data-part="tyres"><circle class="hl" r="145" fill="none" stroke="#1d272b" stroke-width="12"/><circle r="150" fill="none" stroke="#0a0f11" stroke-width="2"/></g>
    <g class="hit" data-part="wheels"><circle class="hl" r="139" fill="none" stroke="#a9b8be" stroke-width="3"/>${spokes}<circle r="9" fill="#2d3b41" stroke="#a9b8be"/><circle cx="0" cy="-132" r="3" fill="#ff7a1a"/></g>
    <g class="hit" data-part="discs"><circle class="rotor hl" r="36" fill="none" stroke="#9aa6ac" stroke-width="5" stroke-dasharray="9 3"/><circle r="30" fill="none" stroke="#6c7a80" stroke-width="1"/></g>
  </g></g>`;
}
function build() {
  const ringsSvg = [34, 50].map((t, i) => `<circle id="ring${i}" r="${f1(t * PX_PER_TOOTH)}" fill="none" stroke="#7f949c" stroke-width="3" stroke-dasharray="${f1(2 * Math.PI * t * PX_PER_TOOTH / t * .5)} ${f1(2 * Math.PI * t * PX_PER_TOOTH / t * .5)}"/>`).join('');
  const cogsSvg = B.cogs.map((t, i) => `<circle id="cog${i}" r="${f1(t * PX_PER_TOOTH)}" fill="none" stroke="#6f8791" stroke-width="2" stroke-dasharray="${f1(Math.PI * PX_PER_TOOTH)} ${f1(Math.PI * PX_PER_TOOTH)}"/>`).join('');
  const tube = (d, w = 7) => `<path d="${d}" fill="none" stroke="#66787f" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `
<svg id="bike" viewBox="40 -100 820 640" role="img" aria-label="Side view of the Van Rysel EDR AF road bike with rider. Wheels, chain, derailleurs and brakes move as you ride.">
  <defs><clipPath id="clipAll"><rect x="-300" y="-300" width="1500" height="1000"/></clipPath></defs>
  <g id="scene">
    <line id="groundBase" x1="-400" y1="512" x2="1300" y2="512" stroke="#27393f" stroke-width="2"/>
    <line id="ground" x1="-400" y1="520" x2="1300" y2="520" stroke="#2b4046" stroke-width="4" stroke-dasharray="46 40"/>
    <g id="speedlines" stroke="#5fd0e0" stroke-linecap="round" opacity="0"><line x1="-20" y1="60" x2="90" y2="60" stroke-width="2"/><line x1="-60" y1="150" x2="70" y2="150" stroke-width="2"/><line x1="-30" y1="250" x2="110" y2="250" stroke-width="2"/><line x1="-80" y1="330" x2="60" y2="330" stroke-width="2"/></g>
    <g id="pitch"><g id="bikeG">
      ${wheel('wR', RA)}${wheel('wF', FA)}
      <g id="legFar" stroke="#8fa2aa" stroke-width="11" stroke-linecap="round" fill="none"><polyline id="legFarP"/><polyline id="footFar" stroke-width="7" stroke="#b8c4c9"/></g>
      <g id="crankFar"><line id="crankFarL" stroke="#566a72" stroke-width="7" stroke-linecap="round"/><rect id="pedFar" width="26" height="6" rx="2" fill="#566a72"/></g>
      <g class="hit" data-part="frame">
        ${tube(`M${BB.x} ${BB.y} L${RA.x} ${RA.y}`, 6)}${tube(`M336 150 L${RA.x} ${RA.y}`, 5)}
        ${tube(`M${BB.x} ${BB.y} L342 152`, 8)}${tube(`M342 150 L586 150`, 8)}${tube(`M${BB.x} ${BB.y} L598 196`, 11)}
        <path class="hl" d="M342 150 L586 150 L598 196 L${BB.x} ${BB.y} L342 152" fill="none" stroke="transparent" stroke-width="12"/>
        <rect x="578" y="140" width="22" height="58" rx="5" fill="#4a5b62" transform="rotate(-17 589 169)"/>
      </g>
      <g class="hit" data-part="fork">${tube(`M594 196 L${FA.x} ${FA.y}`, 8)}<path class="hl" d="M594 196 L${FA.x} ${FA.y}" fill="none" stroke="transparent" stroke-width="12"/></g>
      <g class="hit" data-part="saddle"><path class="hl" d="M300 98 Q316 88 346 92 L350 99 Q320 104 300 104 Z" fill="#232e32" stroke="#8fa2aa" stroke-width="2"/>${tube('M342 150 L322 100', 5)}</g>
      <g class="hit" data-part="handlebar">${tube('M588 140 L628 126', 8)}<path class="hl" d="M628 126 L646 126 C672 126 690 138 688 166 C686 190 670 196 654 190" fill="none" stroke="#3a474d" stroke-width="7" stroke-linecap="round"/></g>
      <g id="cables" fill="none" stroke-width="1.6" stroke-linecap="round">
        <path id="cabRear" d="M668 150 C640 140 600 150 560 200 L440 330 L270 395" stroke="#7aa5b0"/>
        <path id="cabFront" d="M664 156 C630 150 600 170 560 215 L420 350 L384 372" stroke="#5f8fa0"/>
        <path id="cabBrakeF" d="M668 146 C640 130 618 150 606 200 L${FA.x - 26} ${FA.y - 26}" stroke="#a46"/>
        <path id="cabBrakeR" d="M664 142 C610 125 480 200 330 290 L${RA.x + 26} ${RA.y + 20}" stroke="#a46"/>
      </g>
      <g id="hood" class="hit" data-part="levers">
        <path class="hl" d="M652 128 C672 124 692 130 698 150 L700 160 C690 166 676 160 664 150 Z" fill="#232e32" stroke="#8fa2aa" stroke-width="2"/>
        <g id="blade"><path d="M698 152 C702 172 694 196 684 214" fill="none" stroke="#c9d3d7" stroke-width="5" stroke-linecap="round"/><path id="paddle" d="M692 154 C694 170 688 186 680 198" fill="none" stroke="#ff7a1a" stroke-width="3" stroke-linecap="round"/></g>
      </g>
      <g id="drive">
        <g class="hit" data-part="cassette"><g id="cassette" transform="translate(${RA.x} ${RA.y})">${cogsSvg}</g><circle id="cogTarget" cx="${RA.x}" cy="${RA.y}" r="10" fill="none" stroke="#5fd0e0" stroke-width="2.5" stroke-dasharray="3 3"/></g>
        <g class="hit" data-part="chainset"><g id="rings" transform="translate(${BB.x} ${BB.y})">${ringsSvg}</g><g id="spider" transform="translate(${BB.x} ${BB.y})"></g></g>
        <path id="chainShadow" fill="none" stroke="#0a0f11" stroke-width="5" opacity=".5"/>
        <g class="hit" data-part="chain"><path id="chain" class="hl" fill="none" stroke="#c9d3d7" stroke-width="3.4" stroke-linejoin="round" stroke-dasharray="3.2 2.4"/></g>
        <g class="hit" data-part="rearD" id="rd"><g class="hl"><path id="rdPar" fill="none" stroke="#3b4b52" stroke-width="5" stroke-linecap="round"/><line id="rdCage" stroke="#52656d" stroke-width="6" stroke-linecap="round"/></g><circle id="rdU" r="7" fill="#1a2327" stroke="#ff7a1a" stroke-width="2"/><circle id="rdD" r="7" fill="#1a2327" stroke="#a9b8be" stroke-width="2"/><circle id="rdHanger" r="5" fill="#3b4b52"/></g>
        <g class="hit" data-part="frontD" id="fd"><line id="fdArm" stroke="#3b4b52" stroke-width="4"/><rect id="fdCage" class="hl" width="12" height="26" rx="3" fill="#3b4b52" stroke="#a9b8be" stroke-width="2"/><rect id="fdClamp" x="350" y="236" width="14" height="14" rx="3" fill="#3b4b52"/></g>
        <g class="hit" data-part="bb"><circle class="hl" cx="${BB.x}" cy="${BB.y}" r="9" fill="#2d3b41" stroke="#a9b8be" stroke-width="2"/></g>
      </g>
      <g id="calipers">
        <g class="hit" data-part="calipers"><rect id="calF" class="hl" x="${FA.x - 36}" y="${FA.y - 38}" width="22" height="16" rx="4" fill="#3a2a2a" stroke="#ff5a5a" stroke-width="2" transform="rotate(-38 ${FA.x - 25} ${FA.y - 30})"/><rect id="calR" class="hl" x="${RA.x + 14}" y="${RA.y + 14}" width="22" height="16" rx="4" fill="#3a2a2a" stroke="#ff5a5a" stroke-width="2" transform="rotate(40 ${RA.x + 25} ${RA.y + 22})"/></g>
      </g>
      <g id="crankNear"><line id="crankNearL" stroke="#8fa2aa" stroke-width="8" stroke-linecap="round"/><rect id="pedNear" width="26" height="6" rx="2" fill="#a9b8be"/></g>
      <g id="rider" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <polyline id="torso" stroke="#38bdf8" stroke-width="23"/>
        <polyline id="armFar" stroke="#2b8fc2" stroke-width="9"/>
        <circle id="head" r="15" fill="#e8c9a8" stroke="none"/><path id="helmet" stroke="#ff7a1a" stroke-width="9" fill="none"/>
        <polyline id="legNearP" stroke="#d3dce0" stroke-width="12"/><polyline id="footNear" stroke="#e9eef0" stroke-width="6"/>
        <polyline id="armNear" stroke="#38bdf8" stroke-width="10"/>
        <circle id="handNear" r="7" fill="#e8c9a8" stroke="none"/>
      </g>
      <g class="zoomOnly" font-family="IBM Plex Mono, monospace" font-size="8" fill="#5fd0e0">
        <text id="lblRing" x="${BB.x - 18}" y="${BB.y + 58}">chainrings 50T / 34T</text><text x="${RA.x - 38}" y="${RA.y - 42}">cassette 11-34T</text>
        <text id="lblRD" x="${RA.x - 20}" y="${RA.y + 82}">rear derailleur</text><text x="${BB.x + 10}" y="${BB.y - 66}">front derailleur</text>
      </g>
    </g></g>
  </g>
</svg>`;
}
$('#bikeWrap').innerHTML = build();
const svg = $('#bike');

/* ---------- geometry helpers ---------- */
function hullPath(cs) {
  const n = cs.length, seg = [];
  for (let i = 0; i < n; i++) {
    const a = cs[i], b = cs[(i + 1) % n], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    const al = clamp((a.r - b.r) / d, -1, 1), be = Math.sqrt(1 - al * al), nx = al * ux + be * uy, ny = al * uy - be * ux;
    seg.push({ p1: [a.x + a.r * nx, a.y + a.r * ny], p2: [b.x + b.r * nx, b.y + b.r * ny], ang: Math.atan2(ny, nx) });
  }
  let d = `M${f1(seg[0].p1[0])} ${f1(seg[0].p1[1])}`, len = 0;
  for (let i = 0; i < n; i++) {
    const c = cs[(i + 1) % n], nx = seg[(i + 1) % n], dl = (((nx.ang - seg[i].ang) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    d += ` L${f1(seg[i].p2[0])} ${f1(seg[i].p2[1])} A${f1(c.r)} ${f1(c.r)} 0 ${dl > Math.PI ? 1 : 0} 1 ${f1(nx.p1[0])} ${f1(nx.p1[1])}`;
  }
  return d + ' Z';
}
const circleIntersect = (p, r1, q, r2) => { // upper intersection
  const dx = q[0] - p[0], dy = q[1] - p[1], d = clamp(Math.hypot(dx, dy), Math.abs(r1 - r2) + 1e-3, r1 + r2 - 1e-3);
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r1 * r1 - a * a)), ux = dx / d, uy = dy / d;
  const c1 = [p[0] + a * ux - h * uy, p[1] + a * uy + h * ux], c2 = [p[0] + a * ux + h * uy, p[1] + a * uy - h * ux];
  return c1[1] < c2[1] ? c1 : c2;
};
const twoLink = (p, q, l1, l2, pick) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.5), ux = dx / (Math.hypot(dx, dy) || 1), uy = dy / (Math.hypot(dx, dy) || 1);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const k1 = [p[0] + a * ux - h * uy, p[1] + a * uy + h * ux], k2 = [p[0] + a * ux + h * uy, p[1] + a * uy - h * ux];
  return pick(k1, k2);
};
const pts = a => a.map(p => `${f1(p[0])},${f1(p[1])}`).join(' ');

/* rider posture targets */
const SEAT = [318, 95];
const PO = {
  tops:     { hip: SEAT, hand: [632, 126], span: 212 },
  hoods:    { hip: SEAT, hand: [664, 135], span: 222 },
  drops:    { hip: SEAT, hand: [680, 178], span: 228 },
  standing: { hip: [352, 82], hand: [664, 135], span: 226 },
};
const rider = { hip: [...SEAT], hand: [664, 135], span: 222 };
const els = {
  wR: $('#wR .spin'), wF: $('#wF .spin'), cassette: $('#cassette'), rings: $('#rings'),
  chain: $('#chain'), chainShadow: $('#chainShadow'), rdPar: $('#rdPar'), rdCage: $('#rdCage'), rdU: $('#rdU'), rdD: $('#rdD'), rdHanger: $('#rdHanger'),
  fdCage: $('#fdCage'), fdClamp: $('#fdClamp'), cogTarget: $('#cogTarget'),
  crankNear: $('#crankNearL'), crankFar: $('#crankFarL'), pedNear: $('#pedNear'), pedFar: $('#pedFar'),
  legNear: $('#legNearP'), footNear: $('#footNear'), legFar: $('#legFarP'), footFar: $('#footFar'),
  torso: $('#torso'), armNear: $('#armNear'), armFar: $('#armFar'), head: $('#head'), helmet: $('#helmet'), handNear: $('#handNear'),
  blade: $('#blade'), paddle: $('#paddle'), scene: $('#scene'), pitch: $('#pitch'), ground: $('#ground'), speedlines: $('#speedlines'),
  rotorR: $('#wR .rotor'), rotorF: $('#wF .rotor'), calF: $('#calF'), calR: $('#calR'),
};
window.__els = els;

/* ---------- state ---------- */
let state = null;
const input = { power: 0, grade: 0, posture: 'hoods', mu: 0.8, layout: 'leftFront' };
const press = { front: 0, rear: 0, both: 0 };
const held = { L: false, R: false, F: false, Rr: false, space: false };
const disp = { ring: 0, cog: 4, chainOff: 0, ground: 0 };
let paused = false, viewZoom = false;
const WIDE = [40, -100, 820, 640];
const freshState = () => { const s = L.initialState(); s.ringIdx = s.ringTarget = 0; s.cogIdx = s.cogTarget = 4; return s; };
state = freshState();
const flash = {};                       // key -> expiry time (s)
const mark = (k, secs = 2) => { flash[k] = clock + secs; };
let clock = 0;
const teethAt = (arr, x) => { const i = clamp(Math.floor(x), 0, arr.length - 1), j = Math.min(arr.length - 1, i + 1); return arr[i] + (arr[j] - arr[i]) * clamp(x - i, 0, 1); };
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * clamp(t, 0, 1)));
let cache = {};
const setA = (el, k, v) => { const key = el.id + k; if (cache[key] !== v) { cache[key] = v; el.setAttribute(k, v); } };

/* ---------- render ---------- */
function render(dt) {
  const s = state, k = 1 - Math.exp(-14 * dt);
  disp.ring += (s.ringIdx - disp.ring) * k; disp.cog += (s.cogIdx - disp.cog) * k;
  const ringT = teethAt(B.rings, disp.ring), cogT = teethAt(B.cogs, disp.cog), ringR = ringT * PX_PER_TOOTH, cogR = cogT * PX_PER_TOOTH;
  els.wR.setAttribute('transform', `rotate(${(s.wheelAngle * 180 / Math.PI) % 360})`);
  els.wF.setAttribute('transform', `rotate(${(s.wheelAngle * 180 / Math.PI) % 360})`);
  els.cassette.setAttribute('transform', `translate(${RA.x} ${RA.y}) rotate(${(s.wheelAngle * 180 / Math.PI) % 360})`);
  els.rings.setAttribute('transform', `translate(${BB.x} ${BB.y}) rotate(${(s.crankAngle * 180 / Math.PI) % 360})`);
  for (let i = 0; i < B.cogs.length; i++) { const c = $('#cog' + i), on = i === s.cogIdx; setA(c, 'stroke', on ? '#ff7a1a' : '#6f8791'); setA(c, 'stroke-width', on ? 3.4 : 2); }
  for (let i = 0; i < 2; i++) { const c = $('#ring' + i), on = i === s.ringIdx; setA(c, 'stroke', on ? '#ff7a1a' : '#7f949c'); setA(c, 'stroke-width', on ? 4 : 3); }
  setA(els.cogTarget, 'r', f1(B.cogs[s.cogTarget] * PX_PER_TOOTH + 4));
  setA(els.cogTarget, 'stroke', s.cogTarget !== s.cogIdx ? '#5fd0e0' : 'transparent');

  // chain + rear derailleur cage
  const U = [RA.x + 2, RA.y + cogR + 15], slack = clamp((84 - (ringT + cogT)) / 39, 0, 1), al = (-15 + 70 * slack) * Math.PI / 180;
  const D = [U[0] + 36 * Math.sin(al), U[1] + 36 * Math.cos(al)];
  const d = hullPath([{ x: RA.x, y: RA.y, r: cogR }, { x: BB.x, y: BB.y, r: ringR }, { x: D[0], y: D[1], r: 7 }, { x: U[0], y: U[1], r: 7 }]);
  els.chain.setAttribute('d', d); els.chainShadow.setAttribute('d', d);
  if (s.pedalling) disp.chainOff -= ringR * (s.cadence * 2 * Math.PI / 60) * dt;
  els.chain.setAttribute('stroke-dashoffset', f1(disp.chainOff));
  els.chain.setAttribute('stroke', s.chainDropped ? '#ff5a5a' : '#c9d3d7');
  els.rdPar.setAttribute('d', `M${RA.x - 10} ${RA.y + 12} L${f1(U[0])} ${f1(U[1])}`);
  els.rdCage.setAttribute('x1', f1(U[0])); els.rdCage.setAttribute('y1', f1(U[1])); els.rdCage.setAttribute('x2', f1(D[0])); els.rdCage.setAttribute('y2', f1(D[1]));
  els.rdU.setAttribute('cx', f1(U[0])); els.rdU.setAttribute('cy', f1(U[1])); els.rdD.setAttribute('cx', f1(D[0])); els.rdD.setAttribute('cy', f1(D[1]));
  els.rdHanger.setAttribute('cx', RA.x - 10); els.rdHanger.setAttribute('cy', RA.y + 12);
  const fx = BB.x - 34, fy = BB.y - ringR - 20;
  els.fdCage.setAttribute('x', f1(fx)); els.fdCage.setAttribute('y', f1(fy));
  const arm = $('#fdArm'); if (arm) { arm.setAttribute('x1', 366); arm.setAttribute('y1', 233); arm.setAttribute('x2', f1(fx + 6)); arm.setAttribute('y2', f1(fy + 13)); }

  // cranks + legs
  const R = 75, ph = s.crankAngle, pN = [BB.x + R * Math.cos(ph), BB.y + R * Math.sin(ph)], pF = [BB.x - R * Math.cos(ph), BB.y - R * Math.sin(ph)];
  const setCrank = (el, ped, p) => { el.setAttribute('x1', BB.x); el.setAttribute('y1', BB.y); el.setAttribute('x2', f1(p[0])); el.setAttribute('y2', f1(p[1])); ped.setAttribute('x', f1(p[0] - 13)); ped.setAttribute('y', f1(p[1] - 3)); };
  setCrank(els.crankNear, els.pedNear, pN); setCrank(els.crankFar, els.pedFar, pF);
  const kb = reduced ? 1 : 1 - Math.exp(-9 * dt), T = PO[input.posture];
  rider.hip = rider.hip.map((v, i) => v + (T.hip[i] - v) * kb); rider.hand = rider.hand.map((v, i) => v + (T.hand[i] - v) * kb); rider.span += (T.span - rider.span) * kb;
  const leg = (ped, legEl, footEl) => {
    const ank = [ped[0] - 6, ped[1] - 12], toe = [ped[0] + 17, ped[1] - 5], knee = twoLink(rider.hip, ank, 195, 190, (a, b) => a[0] > b[0] ? a : b);
    legEl.setAttribute('points', pts([rider.hip, knee, ank])); footEl.setAttribute('points', pts([ank, toe]));
  };
  leg(pN, els.legNear, els.footNear); leg(pF, els.legFar, els.footFar);
  const sh = circleIntersect(rider.hip, 225, rider.hand, rider.span), el = twoLink(sh, rider.hand, 118, 112, (a, b) => a[1] > b[1] ? a : b);
  els.torso.setAttribute('points', pts([rider.hip, sh]));
  els.armNear.setAttribute('points', pts([sh, el, rider.hand])); els.armFar.setAttribute('points', pts([sh, [el[0] - 8, el[1] + 2], [rider.hand[0] - 8, rider.hand[1] + 3]]));
  const ux = sh[0] - rider.hip[0], uy = sh[1] - rider.hip[1], ul = Math.hypot(ux, uy) || 1, hd = [sh[0] + ux / ul * 26 + 6, sh[1] + uy / ul * 26 - 4];
  els.head.setAttribute('cx', f1(hd[0])); els.head.setAttribute('cy', f1(hd[1]));
  els.helmet.setAttribute('d', `M${f1(hd[0] - 15)} ${f1(hd[1] - 2)} A16 16 0 0 1 ${f1(hd[0] + 15)} ${f1(hd[1] - 6)}`);
  els.handNear.setAttribute('cx', f1(rider.hand[0])); els.handNear.setAttribute('cy', f1(rider.hand[1]));

  // brakes, levers, heat
  const rightWheel = input.layout === 'leftFront' ? 'rear' : 'front';
  const lp = lever.rear !== undefined ? (rightWheel === 'rear' ? lever.rear : lever.front) : 0;
  els.blade.setAttribute('transform', `rotate(${f1(-lp * 18)} 698 152)`);
  const col = t => `rgb(${mix([154, 166, 172], [255, 74, 26], (t - 25) / 325).join(',')})`;
  els.rotorF.setAttribute('stroke', col(s.tempF)); els.rotorR.setAttribute('stroke', col(s.tempR));
  els.calF.setAttribute('fill', `rgb(${mix([58, 42, 42], [200, 40, 40], lever.front || 0).join(',')})`);
  els.calR.setAttribute('fill', `rgb(${mix([58, 42, 42], [200, 40, 40], lever.rear || 0).join(',')})`);

  // world: gradient tilt, braking pitch, ground scroll
  const tilt = -Math.atan(input.grade / 100) * 180 / Math.PI * 1.6;
  const lb = s.lastBrake, pitch = lb ? clamp(lb.decel / 9.81 * 9, 0, 5) + (lb.endo ? 5 : 0) : 0;
  disp.pitch = (disp.pitch || 0) + (pitch - (disp.pitch || 0)) * (reduced ? 1 : 1 - Math.exp(-10 * dt));
  els.scene.setAttribute('transform', `rotate(${f1(tilt)} 450 512)`);
  els.pitch.setAttribute('transform', `rotate(${f1(disp.pitch)} ${FA.x} 512)`);
  disp.ground += s.v * 70 * dt; els.ground.setAttribute('stroke-dashoffset', f1(disp.ground % 86));
  els.speedlines.setAttribute('opacity', f1(clamp((s.v - 6) / 10, 0, 0.7)));
}
const lever = { front: 0, rear: 0 };

/* ---------- teaching content ---------- */
const PARTS = {
  levers: ['Shimano Claris ST-R2000 dual-control levers', 'Shifting and braking in one lever. Cables hidden under the bar tape.', 'Left hand = front derailleur. Right hand = rear derailleur. Big lever (the whole brake lever swept inward) = bigger ring or cog. Small paddle behind it = smaller ring or cog. Pull the lever toward the bar to brake. On the right lever the big lever can shift 1 or 2 cogs depending on how far you sweep. You can only shift while the cranks are turning.', 'Can’t reach them from the tops, so move to the hoods or drops to shift or brake.'],
  rearD: ['Shimano Claris RD-R2000 rear derailleur', 'Moves the chain across the 8 cogs and keeps it tight.', 'A parallelogram linkage shifts the whole cage sideways when the cable is pulled or released. The upper (guide) pulley lines up under the chosen cog; the lower (tension) pulley is spring-loaded and takes up the slack, which changes with gear combination. A bent derailleur hanger or stretched cable makes shifting noisy.', 'Keep it clean and lubricated; protect it when the bike is laid down.'],
  frontD: ['Shimano Claris FD-R2000 front derailleur', 'Pushes the chain between the 34T and 50T chainrings.', 'The cage sits over the chain just above the rings. Shifting up to the 50T needs light pedal force; the chain climbs on the ramps and pins of the big ring. If the chain rubs the cage in big-big or small-small combinations, that is cross-chaining.', 'Front shifts are rare. Plan them, ease the pedals, then adjust with the rear.'],
  cassette: ['Shimano Claris 8-speed cassette, 11-34T', 'Eight cogs at the back wheel: 11-13-15-17-20-23-28-34.', 'Small cog = hard gear and high speed per pedal turn. Big cog = easy gear for climbing. Each step changes the ratio by about 10 to 20 percent, which is about the change in cadence you will feel.', 'Wide range for hills; the gaps are bigger than on 11 or 12-speed.'],
  chain: ['KMC Z8.3 chain, 112 links', 'Carries pedal force to the rear wheel.', 'The chain only moves up or down the cassette while it is moving, so you have to be pedalling to shift. Length is set so it works on big-big (with a little to spare) and doesn’t go slack on small-small. It stretches with wear; replace before it chews the cassette.', 'Clean and oil it regularly; check wear with a chain checker.'],
  chainset: ['Prowheel 50/34T chainset, 170 mm cranks (XS to M)', 'Two chainrings: 34T for climbing and starts, 50T for speed.', 'The cranks are levers: 170 mm of leverage. The ring size sets how far the chain moves per pedal turn. The jump between 34T and 50T is big, which is why a front shift needs 2 to 3 rear cogs of correction.', 'Some markets list a 48/32T chainset; this model uses the 50/34T from Decathlon’s European page.'],
  bb: ['Bottom bracket (Thun Ibex, 119 mm)', 'The bearing the cranks spin on.', 'It lets both cranks turn smoothly while sitting in the frame’s bottom bracket shell. Not much to see here until it creaks or feels rough.', 'Replace when it feels gritty or has play.'],
  discs: ['160 mm brake rotors, front and rear', 'The steel discs the pads squeeze.', 'Braking turns your speed into heat in the rotor. The rotor colour here shows its temperature. Very hot pads and rotors lose grip (fade), which is why you brake in short firm bursts on long descents instead of dragging.', 'New pads need bedding in: 20 to 30 stops from about 25 km/h, without locking the wheel.'],
  calipers: ['Tektro MD-C550 mechanical disc calipers', 'Cable-pulled calipers that squeeze the rotor.', 'Pulling the lever tugs a cable, which moves one pad toward the rotor; the rotor flexes slightly and meets the fixed pad. Mechanical discs need occasional pad adjustment as pads wear. Much more stopping power than rim brakes, and they work the same when wet.', 'Lever travel growing = adjust the pad barrel.'],
  wheels: ['Aluminium wheels, thru-axles 12x100 front and 12x142 rear', 'Light rims with 28 spokes, tubeless ready.', 'Thru-axles are stiff and line the rotor up with the caliper every time. The wheel’s rolling circumference of about 2.155 m turns your cadence into speed.', 'Check spokes and axle tightness before big rides.'],
  tyres: ['700x32 tyres (Triban Protect)', 'Wide tyres for comfort and grip.', 'Grip is the limit for braking: dry roads give lots, wet roads give much less. Frame and fork fit up to 38 mm tyres (35 mm with mudguards).', 'About 4 to 6 bar is typical for 32 mm; check the sidewall.'],
  frame: ['Aluminium 6061 frame, endurance geometry', 'About 1.6 kg in size M.', 'Taller head tube and relaxed fit than a race bike, so you sit more upright, which is easier on the back and gives you good control when braking.', 'Bike weight with everything: about 10.6 kg.'],
  fork: ['Carbon fork with aluminium steerer', 'About 640 g in size M, with a 12 mm thru-axle.', 'Carbon absorbs some road buzz while staying stiff for steering and braking. Never use the fork for storage on a bike rack with a quick-release clamp.', 'Inspect after a crash.'],
  handlebar: ['Aluminium drop handlebar, 31.8 mm clamp', 'Tops, hoods and drops give you three hand positions.', 'Different hand positions change how you breathe, how aero you are and how much control you have. See the Posture tab.', 'Bar tape hides the shift and brake cables.'],
  saddle: ['Decathlon Comfort saddle', 'Where you sit.', 'Saddle height decides how your legs extend: at the bottom of the stroke the knee should be slightly bent, about 25 to 35 degrees.', 'If knees hurt, check height and cadence before changing anything else.'],
};
const POSTURES = {
  tops:     { name: 'Tops', key: 1, hands: 'Hands on the flat part of the bar, close to the stem.', when: 'Relaxed cruising on flat roads, easy seated climbing, resting your wrists.', why: 'Upright, open chest, easiest on breathing and shoulders. But the levers are out of reach: you cannot brake or shift from here, so move your hands before a junction or corner.', fx: 'Drag area 0.38 m². Braking and shifting: unavailable.' },
  hoods:    { name: 'Hoods', key: 2, hands: 'Hands on the shifter hoods, wrists straight, elbows slightly bent.', when: 'Default for most riding, braking, shifting, seated climbing.', why: 'Both the brake lever and the shift paddles are under your fingers. Good balance between comfort, control and aerodynamics.', fx: 'Drag area 0.33 m². Full braking and shifting.' },
  drops:    { name: 'Drops', key: 3, hands: 'Hands in the lower part of the bar, back flat, head up.', when: 'Descending, headwinds, fast flats, hard braking.', why: 'Lowers your torso (less drag) and gives a firm grip and a lower centre of gravity for braking. Braking from the drops is stronger and more stable.', fx: 'Drag area 0.29 m². CoG slightly forward and lower: harder to lift the rear wheel.' },
  standing: { name: 'Standing', key: 4, hands: 'Out of the saddle, hands on the hoods, bike rocking slightly under you.', when: 'Short steep hills, accelerating, getting going from a standstill.', why: 'Uses body weight to push the pedals, so you can produce more force at low cadence. It costs more energy and is draggier, so use it for short efforts. Shift to a harder gear a click before you stand because it feels easier once you stand up.', fx: 'Drag area 0.42 m². Higher pedal force limit; CoG higher.' },
};
const COACH_STATIC = `
<h3>When to shift: the rules</h3>
<ul>
<li><b>Keep cadence 75 to 95 rpm.</b> If it drifts out of that for more than a few seconds, shift.</li>
<li><b>Shift early.</b> Before the hill, junction or corner, while the pedal force is still light. Don&rsquo;t wait until you are grinding.</li>
<li><b>Keep pedalling, ease the force.</b> The chain only moves while the cranks turn; hard force on the chain makes a crunch and wears parts.</li>
<li><b>Small ring</b> for starts, hills and slow riding. <b>Big ring</b> for flat, fast riding.</li>
<li><b>Rear shifts often, front shifts rarely.</b> After a front shift, correct the rear 2 to 3 cogs the other way.</li>
<li><b>Avoid cross-chaining:</b> big ring with the two biggest cogs, small ring with the two smallest.</li>
<li><b>Before you stop,</b> shift to an easy gear so you can start again.</li>
</ul>`;

/* ---------- panels ---------- */
const hud = $('#hud');
hud.innerHTML = ['speed:Speed:km/h', 'cad:Cadence:rpm', 'gear:Gear:', 'pow:Power:W', 'grade:Gradient:%', 'dist:Distance:m'].map(x => { const [id, l, u] = x.split(':'); return `<div class="stat" id="h-${id}"><small>${l}</small><b>0<i>${u}</i></b></div>`; }).join('');
const setStat = (id, val, unit, cls = '') => { const e = $('#h-' + id); e.className = 'stat ' + cls; e.querySelector('b').innerHTML = `${val}<i>${unit}</i>`; };

$('#posture').innerHTML = Object.entries(POSTURES).map(([k, p]) => `<button class="btn" type="button" data-posture="${k}" aria-pressed="${k === input.posture}">${p.key} · ${p.name}</button>`).join('');

$('#p-coach').innerHTML = `<h3>Coach: do this now</h3><div class="coach" id="coachCard" aria-live="polite"></div>
<h3>Cadence</h3><div class="meter" aria-hidden="true"><i id="cadMark"></i></div><div class="meterlbl"><span>0</span><span>60</span><span>75–95 sweet spot</span><span>110</span><span>160 rpm</span></div>
<h3>Shift &amp; brake log</h3><ol class="log" id="log"><li>Set some power to start pedalling.</li></ol>${COACH_STATIC}`;

function buildGears() {
  let h = '<h3>Gear chart</h3><table aria-label="Gear chart"><thead><tr><th></th>' + B.cogs.map(c => `<th>${c}T</th>`).join('') + '</tr></thead><tbody>';
  for (let r = 1; r >= 0; r--) {
    h += `<tr><th>${B.rings[r]}T</th>` + B.cogs.map((c, i) => `<td id="g${r}_${i}" class="${L.crossChain(r, i) === 'none' ? '' : L.crossChain(r, i)}">${L.gearRatio(B.rings[r], c).toFixed(2)}<br><small>${L.speedKmh(B.rings[r], c, 90).toFixed(0)}</small></td>`).join('') + '</tr>';
  }
  h += '</tbody></table><p class="note">Top number = gear ratio. Bottom = km/h at 90 rpm. Orange outline = your gear. Amber/red = cross-chained.</p>';
  const dup = [];
  B.cogs.forEach((c, i) => { const a = L.gearRatio(34, c); let best = null; B.cogs.forEach((c2, j) => { const b = L.gearRatio(50, c2); if (Math.abs(b - a) / a < 0.06 && (!best || Math.abs(b - a) < Math.abs(L.gearRatio(50, B.cogs[best]) - a))) best = j; }); if (best !== null && a > 2.2) dup.push(`34×${c} ≈ 50×${B.cogs[best]}`); });
  h += `<p class="note"><b>Overlap:</b> ${dup.join(', ') || 'none'}. The same ratio exists on both rings, so you can often shift the front and the rear together to stay at the same effort.</p>`;
  h += `<h3>Which lever does what</h3><div class="lv"><b>Right · big lever</b><span>Rear: next <i>bigger</i> cog, <i>easier</i> (Shift+P: 2 cogs)</span><b>Right · small paddle</b><span>Rear: next <i>smaller</i> cog, <i>harder</i></span><b>Left · big lever</b><span>Front: <i>big ring</i>, <i>harder</i></span><b>Left · small paddle</b><span>Front: <i>small ring</i>, <i>easier</i></span></div>
  <p class="note">Rule of thumb: <b>big lever = bigger ring or cog</b>, <b>small paddle = smaller ring or cog</b>. Left = front, right = rear. &ldquo;Upshift&rdquo; and &ldquo;downshift&rdquo; are used loosely, so say &ldquo;easier&rdquo; and &ldquo;harder&rdquo;.</p>`;
  h += '<h3>The math, step by step</h3><div id="mathBox"></div>';
  $('#p-gears').innerHTML = h;
}
buildGears();

function mathHTML() {
  const ring = B.rings[state.ringIdx], cog = B.cogs[state.cogIdx], ratio = ring / cog, C = B.circumference;
  const cad = state.cadence > 5 ? state.cadence : 85, dev = ratio * C, perMin = dev * cad, kmh = perMin * 60 / 1000;
  const eIdx = Math.min(B.cogs.length - 1, state.cogIdx + 1), hIdx = Math.max(0, state.cogIdx - 1);
  const eCog = B.cogs[eIdx], hCog = B.cogs[hIdx];
  const n = x => `<mn>${x}</mn>`;
  return `
<div class="math"><b>1 · Gear ratio</b>
<math display="block"><mi>ratio</mi><mo>=</mo><mfrac><mtext>chainring teeth</mtext><mtext>cog teeth</mtext></mfrac><mo>=</mo><mfrac>${n(ring)}${n(cog)}</mfrac><mo>=</mo>${n(ratio.toFixed(2))}</math>
<div class="why">Formula: the chainring teeth divided by the cog teeth. Reason: each pedal turn pulls ${ring} chain links past you. The cog has only ${cog} teeth, so those ${ring} links turn the cog <math><mfrac>${n(ring)}${n(cog)}</mfrac></math> times. The cog is bolted to the wheel, so the wheel turns ${ratio.toFixed(2)} times per pedal turn.</div></div>
<div class="math"><b>2 · Distance per pedal turn</b>
<math display="block"><mi>D</mi><mo>=</mo><mi>ratio</mi><mo>×</mo><mi>C</mi><mo>=</mo>${n(ratio.toFixed(2))}<mo>×</mo>${n(C)}<mo>=</mo>${n(dev.toFixed(2))}<mtext>&nbsp;m</mtext></math>
<div class="why">Formula: ratio × wheel circumference C. Reason: one wheel turn rolls you forward one circumference (${C} m for a 700x32 tyre), and you get ${ratio.toFixed(2)} wheel turns per pedal turn.</div></div>
<div class="math"><b>3 · Speed from cadence</b>
<math display="block"><mi>v</mi><mo>=</mo><mi>D</mi><mo>×</mo><mi>cadence</mi><mo>×</mo><mfrac>${n(60)}${n(1000)}</mfrac><mo>=</mo>${n(dev.toFixed(2))}<mo>×</mo>${n(Math.round(cad))}<mo>×</mo><mfrac>${n(60)}${n(1000)}</mfrac><mo>=</mo>${n(kmh.toFixed(1))}<mtext>&nbsp;km/h</mtext></math>
<div class="why">Reason: ${dev.toFixed(2)} m per turn × ${Math.round(cad)} turns per minute = ${Math.round(perMin)} m per minute. Multiply by 60 to get metres per hour (${Math.round(perMin * 60).toLocaleString()} m), then divide by 1000 to turn metres into kilometres.${state.cadence > 5 ? '' : ' (Using 85 rpm as an example because you are not pedalling.)'}</div></div>
<div class="math"><b>4 · What one click does to cadence</b>
<math display="block"><msub><mi>cadence</mi><mtext>new</mtext></msub><mo>=</mo><mi>cadence</mi><mo>×</mo><mfrac><msub><mi>cog</mi><mtext>new</mtext></msub><msub><mi>cog</mi><mtext>old</mtext></msub></mfrac></math>
<div class="why">Formula: at the same road speed, cadence is proportional to the cog size. Reason: speed = ratio × C × cadence, and the speed stays the same, so a bigger ratio needs a lower cadence and the other way round, and the ratio changes only through the cog (same ring).
${eIdx !== state.cogIdx ? `<br>One click <b>easier</b> (${cog}T to ${eCog}T): <math><mfrac>${n(eCog)}${n(cog)}</mfrac><mo>=</mo>${n((eCog / cog).toFixed(2))}</math> so cadence rises by ${Math.round((eCog / cog - 1) * 100)}% (${Math.round(cad)} to ${Math.round(cad * eCog / cog)} rpm).` : ''}
${hIdx !== state.cogIdx ? `<br>One click <b>harder</b> (${cog}T to ${hCog}T): <math><mfrac>${n(hCog)}${n(cog)}</mfrac><mo>=</mo>${n((hCog / cog).toFixed(2))}</math> so cadence falls by ${Math.round((1 - hCog / cog) * 100)}% (${Math.round(cad)} to ${Math.round(cad * hCog / cog)} rpm).` : ''}</div></div>
<div class="math"><b>5 · Braking and weight transfer</b>
<math display="block"><msub><mi>N</mi><mtext>front</mtext></msub><mo>=</mo><mi>m</mi><mo>×</mo><mfrac><mrow><mi>g</mi><mi>x</mi><mo>+</mo><mi>a</mi><mi>h</mi></mrow><mi>L</mi></mfrac><mspace width="1em"/><msub><mi>F</mi><mtext>max</mtext></msub><mo>=</mo><mi>μ</mi><mo>×</mo><mi>N</mi></math>
<div class="why">Reason: braking slows the bike but your body wants to keep going, so weight moves onto the front wheel (a = deceleration, h = centre of gravity height, L = wheelbase, x = distance of the centre of gravity ahead of the rear axle, m = mass, g = gravity, μ = tyre grip). Each tyre can deliver at most μ × its load. The front gets heavier, so it can brake harder; the rear gets lighter, so it locks first. When the rear load reaches 0, the rear wheel lifts.</div></div>`;
}

$('#p-parts').innerHTML = `<h3>Click a part</h3><p class="note">Pick a part below or click it on the bike.</p><div class="parts" id="partBtns">${Object.entries(PARTS).map(([k, v]) => `<button class="btn" type="button" data-part="${k}" aria-pressed="false">${v[0].split(' ').slice(0, 3).join(' ').replace(/,$/, '')}</button>`).join('')}</div><div class="detail" id="partDetail"><p class="note">Nothing selected yet.</p></div>`;
$('#p-posture').innerHTML = `<h3>Hand positions</h3>` + Object.entries(POSTURES).map(([k, p]) => `<div class="pcard" data-card="${k}"><h4>${p.key} · ${p.name}</h4><p><b>How:</b> ${p.hands}</p><p><b>When:</b> ${p.when}</p><p><b>Why:</b> ${p.why}</p><p class="note">${p.fx}</p><button class="btn" type="button" data-posture="${k}">Try ${p.name.toLowerCase()}</button></div>`).join('') + `<h3>Fit check</h3><ul><li>At the bottom of the pedal stroke the knee should be slightly bent (about 25 to 35 degrees).</li><li>Elbows soft, shoulders relaxed, back long, eyes up.</li><li>Light grip: you don&rsquo;t need to squeeze the bar.</li><li>Pedal in circles; don&rsquo;t just stamp down.</li></ul>`;

/* ---------- lessons ---------- */
const lastReq = { front: { dir: 1 }, rear: { dir: 1 } };
const LES = [
  { id: 'roll', t: '1 · Roll away', d: 'Start with power on, small ring, and reach 15 km/h.', n: 1, test: c => c.state.ringIdx === 0 && c.state.pedalling && c.state.v * 3.6 >= 15 },
  { id: 'easy', t: '2 · Shift easier (rear)', d: 'Do 2 clean rear shifts to a bigger cog with the right big lever.', n: 2, ev: e => e.type === 'shiftDone' && e.which === 'rear' && e.quality === 'clean' && lastReq.rear.dir > 0 },
  { id: 'hard', t: '3 · Shift harder (rear)', d: 'Do 2 clean rear shifts to a smaller cog with the right small paddle.', n: 2, ev: e => e.type === 'shiftDone' && e.which === 'rear' && e.quality === 'clean' && lastReq.rear.dir < 0 },
  { id: 'front', t: '4 · Front shift + rear fix', d: 'Move to the big ring cleanly, then within 6 s move the rear 2 or more cogs easier.', n: 1, special: true },
  { id: 'stop', t: '5 · Stop like a pro', d: 'Brake from 25 km/h or more to a full stop with the Space key, no lock-up and no wheel lift.', n: 1, ev: e => e.type === 'stop' && e.v0 * 3.6 >= 25 && !e.lock && !e.endo },
  { id: 'climb', t: '6 · Climb in rhythm', d: 'Set the gradient to 6% or more and hold 65 to 95 rpm while pedalling for 10 seconds.', n: 10, tick: (c, dt) => (input.grade >= 6 && c.state.pedalling && c.state.cadence >= 65 && c.state.cadence <= 95) ? dt : 0 },
  { id: 'aero', t: '7 · Get low', d: 'Ride 40 km/h or faster with hands in the drops.', n: 1, test: c => input.posture === 'drops' && c.state.v * 3.6 >= 40 },
];
LES.forEach(l => { l.p = 0; l.done = false; });
let frontDoneAt = -99, frontDoneCog = 0;
function lessonEvent(e) {
  for (const l of LES) {
    if (l.done) continue;
    if (l.ev && l.ev(e)) l.p += 1;
    if (l.id === 'front') {
      if (e.type === 'shiftDone' && e.which === 'front' && e.quality === 'clean' && lastReq.front.dir > 0) { frontDoneAt = clock; frontDoneCog = state.cogIdx; }
      else if (e.type === 'shiftDone' && e.which === 'rear' && clock - frontDoneAt <= 6 && state.cogIdx - frontDoneCog >= 2) l.p = 1;
    }
    if (l.p >= l.n) l.done = true;
  }
}
function lessonTick(dt) {
  const c = { state };
  for (const l of LES) {
    if (l.done) continue;
    if (l.test && l.test(c)) l.p = l.n;
    if (l.tick) l.p += l.tick(c, dt); else if (l.id === 'climb') { /* handled above */ }
    if (l.p >= l.n) l.done = true;
  }
}
function drawLessons() {
  const open = LES.filter(l => !l.done).length;
  $('#p-lessons').innerHTML = `<h3>Guided lessons</h3><p class="note">${open ? `${LES.length - open} of ${LES.length} done. They tick off automatically as you ride.` : 'All lessons complete. Nice riding!'}</p>` + LES.map(l => `<div class="lesson ${l.done ? 'done' : ''}"><div class="tick" aria-hidden="true">${l.done ? '✓' : ''}</div><div style="flex:1"><h4>${l.t}${l.done ? ' <span class="sr-only">(done)</span>' : ''}</h4><p>${l.d}</p>${l.n > 1 && !l.done ? `<progress max="${l.n}" value="${Math.min(l.n, l.p)}"></progress>` : ''}</div></div>`).join('');
}
drawLessons();

/* ---------- log, chips, coach ---------- */
function log(msg, cls = '') { const ol = $('#log'); const li = document.createElement('li'); if (cls) li.className = cls; li.textContent = msg; ol.prepend(li); while (ol.children.length > 40) ol.lastChild.remove(); }
function chips() {
  const s = state, c = [], add = (t, k) => c.push(`<span class="chip ${k}">${t}</span>`);
  if (s.chainDropped) add('CHAIN OFF', 'bad');
  else if (s.power === 0 && s.v > 0.5) add('COASTING: chain not moving', 'warn');
  else if (s.pedalling) add('PEDALLING', 'good');
  if (!s.chainDropped && (s.cogIdx !== s.cogTarget || s.ringIdx !== s.ringTarget)) add(s.pedalling ? 'CHAIN CLIMBING TO NEW GEAR' : 'SHIFT WAITING: PEDAL TO LET THE CHAIN FOLLOW', 'warn');
  const cx = L.crossChain(s.ringIdx, s.cogIdx); if (cx !== 'none') add('CROSS-CHAINED' + (cx === 'severe' ? ' (SEVERE)' : ''), cx === 'severe' ? 'bad' : 'warn');
  if (input.posture === 'tops') add('HANDS ON TOPS: CAN’T BRAKE OR SHIFT', 'warn');
  if (flash.crunch > clock) add('CRUNCH: SHIFT UNDER LOAD', 'bad');
  if (flash.lockF > clock) add('FRONT WHEEL LOCKED', 'bad');
  if (flash.lockR > clock) add('REAR WHEEL SKIDDING', 'bad');
  if (flash.endo > clock) add('REAR WHEEL LIFTING', 'bad');
  if (Math.max(s.tempF, s.tempR) > 250) add('DISC FADE', 'bad');
  if (input.mu < 0.6) add('WET ROAD', 'warn');
  const html = c.join('') || '<span class="chip">Ready</span>'; if (html !== cache.chips) { cache.chips = html; $('#chips').innerHTML = html; }
}
function updateCoach() {
  const s = state, r = L.coach({ ringIdx: s.ringIdx, cogIdx: s.cogIdx, cadence: s.cadence, power: s.power, v: s.v, grade: input.grade, posture: input.posture, front: lever.front, rear: lever.rear, chainDropped: s.chainDropped, wet: input.mu < 0.6 });
  const key = r.level + r.headline + Math.round(s.cadence / 5); const card = $('#coachCard');
  if (cache.coach !== key) {
    cache.coach = key; card.dataset.level = r.level;
    const names = { rightMain: 'Right big lever (P)', rightSmall: 'Right small paddle (L)', leftMain: 'Left big lever (Q)', leftSmall: 'Left small paddle (A)', brake: 'Brake: Space', hoods: 'Move hands to the hoods (2)', rechain: '' };
    card.innerHTML = `<h4>${r.headline}</h4><p>${r.body}</p>${r.action === 'rechain' ? '<button class="btn" id="rechain" type="button">Put chain back on</button>' : r.action ? `<span class="do">Try: ${names[r.action]}</span>` : ''}`;
  }
  $$('.lever').forEach(b => b.classList.toggle('flash', r.action === b.dataset.act));
  $('#cadMark').style.left = clamp(s.cadence / 160 * 100, 0, 99) + '%';
}
function updateBars() {
  const lb = state.lastBrake, fl = lb ? lb.frontLoad : 0.44, rl = lb ? lb.rearLoad : 0.56;
  const set = (id, txt, pct, cls) => { const e = $(id); e.querySelector('b').textContent = txt; e.querySelector('.fill').style.width = clamp(pct, 0, 100) + '%'; e.className = 'bar ' + cls; };
  set('#barF', Math.round(fl * 100) + '% of weight', fl * 100 / 1.4, fl > 1 ? 'hot' : '');
  set('#barR', Math.round(rl * 100) + '% of weight', rl * 100 / 1.4, rl < 0.12 ? 'vhot' : rl < 0.3 ? 'hot' : '');
  const t = (id, T) => set(id, Math.round(T) + ' °C', (T - 25) / 3.25, T > 250 ? 'vhot' : T > 150 ? 'hot' : '');
  t('#tmpF', state.tempF); t('#tmpR', state.tempR);
}
function updateHUD() {
  const s = state, kmh = s.v * 3.6;
  setStat('speed', f1(kmh), 'km/h'); setStat('cad', Math.round(s.cadence), 'rpm', s.cadence > 105 || (s.cadence > 0 && s.cadence < 60) ? 'warn' : s.cadence >= 75 && s.cadence <= 95 ? 'good' : '');
  setStat('gear', `${B.rings[s.ringIdx]}×${B.cogs[s.cogIdx]}`, '', L.crossChain(s.ringIdx, s.cogIdx) !== 'none' ? 'warn' : '');
  setStat('pow', Math.round(s.power), 'W'); setStat('grade', input.grade, '%'); setStat('dist', Math.round(s.dist), 'm');
  for (let r = 0; r < 2; r++) for (let i = 0; i < B.cogs.length; i++) { const td = $(`#g${r}_${i}`); if (td) td.classList.toggle('cur', r === s.ringIdx && i === s.cogIdx); }
}

/* ---------- actions ---------- */
function toast(msg) { log(msg, 'bad'); mark('msg', 2); }
function shift(which, dir, n = 1) {
  const res = L.requestShift(state, which, dir * n, { posture: input.posture, power: state.power, cadence: state.cadence });
  if (!res.ok) { toast({ tops: 'Hands on the tops: you can’t reach the levers. Press 2 for the hoods.', limit: which === 'rear' ? (dir > 0 ? 'Already on the biggest cog (34T).' : 'Already on the smallest cog (11T).') : (dir > 0 ? 'Already on the big ring.' : 'Already on the small ring.'), dropped: 'The chain is off. Put it back on first.' }[res.reason] || 'Shift refused.'); return; }
  lastReq[which] = { dir: Math.sign(dir) };
  state = res.state;
  const pb = $('#paddle'); pb.classList.remove('pulse'); void pb.getBoundingClientRect(); pb.classList.add('pulse');
  const cab = $(which === 'rear' ? '#cabRear' : '#cabFront'); cab.classList.remove('pulse'); void cab.getBoundingClientRect(); cab.classList.add('pulse');
  log(`${which === 'rear' ? 'Rear' : 'Front'} derailleur moved ${dir > 0 ? (which === 'rear' ? 'to a bigger cog (easier)' : 'to the big ring (harder)') : (which === 'rear' ? 'to a smaller cog (harder)' : 'to the small ring (easier)')}${state.pedalling || state.power > 0 ? '' : ': pedal to let the chain follow'}`);
  if (res.quality !== 'clean') { mark('crunch', 2.5); log('You shifted under heavy pedal force: the chain will crunch up the ramps.', 'bad'); }
}
const ACT = { leftMain: () => shift('front', 1), leftSmall: () => shift('front', -1), rightMain: (e) => shift('rear', 1, e && e.shiftKey ? 2 : 1), rightSmall: () => shift('rear', -1) };
$$('.lever[data-act]').forEach(b => b.addEventListener('click', e => ACT[b.dataset.act](e)));
document.addEventListener('click', e => {
  if (e.target.id === 'rechain') { state = Object.assign({}, state, { chainDropped: false, ringIdx: 0, ringTarget: 0 }); log('Chain back on the small ring. Pedal gently.', 'good'); }
});
const holdBtn = (btn, key) => {
  const on = e => { held[key] = true; btn.classList.add('on'); btn.setPointerCapture && e.pointerId !== undefined && btn.setPointerCapture(e.pointerId); };
  const off = () => { held[key] = false; btn.classList.remove('on'); };
  btn.addEventListener('pointerdown', e => { e.preventDefault(); on(e); }); btn.addEventListener('pointerup', off); btn.addEventListener('pointercancel', off); btn.addEventListener('lostpointercapture', off);
  btn.addEventListener('keydown', e => { if (e.key === 'Enter') { held[key] = true; btn.classList.add('on'); } }); btn.addEventListener('keyup', e => { if (e.key === 'Enter') off(); });
};
holdBtn($('#brkL'), 'L'); holdBtn($('#brkR'), 'R');
function setLayout() { const lf = input.layout === 'leftFront'; $('#nameL').textContent = lf ? 'front' : 'rear'; $('#nameR').textContent = lf ? 'rear' : 'front'; }
$('#layout').addEventListener('change', e => { input.layout = e.target.value; setLayout(); });
$('#surface').addEventListener('change', e => { input.mu = +e.target.value; log(input.mu < 0.6 ? 'Wet road: less grip, brake earlier and gentler.' : 'Dry road.'); });
const power = $('#power'), grade = $('#grade');
const setPower = v => { input.power = clamp(v, 0, 400); power.value = input.power; $('#powerOut').textContent = input.power + ' W'; };
const setGrade = v => { input.grade = clamp(v, -10, 14); grade.value = input.grade; $('#gradeOut').textContent = input.grade + ' %'; };
power.addEventListener('input', () => setPower(+power.value)); grade.addEventListener('input', () => setGrade(+grade.value));
function setPosture(k) { input.posture = k; $$('[data-posture]').forEach(b => { if (b.closest('#posture')) b.setAttribute('aria-pressed', b.dataset.posture === k); }); $$('.pcard').forEach(c => c.setAttribute('aria-current', c.dataset.card === k)); log(`Posture: ${POSTURES[k].name}.`); }
document.addEventListener('click', e => { const b = e.target.closest('[data-posture]'); if (b) setPosture(b.dataset.posture); });
setPosture('hoods'); log('Ready. Set power to start pedalling.');
$('#pause').addEventListener('click', e => { paused = !paused; e.target.textContent = paused ? 'Resume' : 'Pause'; });
$('#reset').addEventListener('click', () => { state = freshState(); disp.ring = 0; disp.cog = 4; setPower(0); setGrade(0); log('Reset: small ring, 20T cog, stopped.'); });
$('#view').addEventListener('click', () => setZoom(!viewZoom));
function setZoom(z) { viewZoom = z; $('#view').setAttribute('aria-pressed', z); $('#view').textContent = z ? 'Zoom: whole bike' : 'Zoom: drivetrain'; svg.classList.toggle('zoomed', z); }
let vbT = [...WIDE];
function animVB(dt) { const tgt = viewZoom ? [140, 285, 380, 200] : WIDE; const k = reduced ? 1 : 1 - Math.exp(-8 * dt); vbT = vbT.map((v, i) => v + (tgt[i] - v) * k); svg.setAttribute('viewBox', vbT.map(f1).join(' ')); }

/* part picking */
function pickPart(id) {
  const p = PARTS[id]; if (!p) return;
  $$('#partBtns .btn').forEach(b => b.setAttribute('aria-pressed', b.dataset.part === id));
  $$('.hit').forEach(h => h.classList.toggle('sel', h.dataset.part === id));
  $('#partDetail').innerHTML = `<h4>${p[0]}</h4><div class="spec">${p[1]}</div><p>${p[2]}</p><p class="note"><b>Tip:</b> ${p[3]}</p>`;
  setZoom(['cassette', 'rearD', 'frontD', 'chain', 'chainset', 'bb'].includes(id));
  selectTab('parts');
}
document.addEventListener('click', e => { const h = e.target.closest('.hit[data-part]'); if (h && svg.contains(h)) pickPart(h.dataset.part); const b = e.target.closest('#partBtns .btn'); if (b) pickPart(b.dataset.part); });

/* tabs */
function selectTab(name) {
  $$('#tabs [role=tab]').forEach(t => t.setAttribute('aria-selected', t.id === 't-' + name));
  $$('.pane').forEach(p => p.hidden = p.id !== 'p-' + name);
}
$('#tabs').addEventListener('click', e => { const t = e.target.closest('[role=tab]'); if (t) selectTab(t.id.slice(2)); });
$('#tabs').addEventListener('keydown', e => { const tabs = $$('#tabs [role=tab]'), i = tabs.indexOf(document.activeElement); if (i < 0) return; if (e.key === 'ArrowRight') { tabs[(i + 1) % tabs.length].focus(); e.preventDefault(); } if (e.key === 'ArrowLeft') { tabs[(i + tabs.length - 1) % tabs.length].focus(); e.preventDefault(); } });

/* keyboard */
const typing = t => t && (t.tagName === 'SELECT' || (t.tagName === 'INPUT' && t.type !== 'range'));
document.addEventListener('keydown', e => {
  if (typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (e.code === 'Space') { if (e.target.tagName !== 'BUTTON' || true) e.preventDefault(); held.space = true; return; }
  if (e.target.tagName === 'INPUT' && e.target.type === 'range' && k.startsWith('arrow')) return;
  if (k === 'f') held.F = true; else if (k === 'r') held.Rr = true;
  else if (!e.repeat && k === 'q') ACT.leftMain(); else if (!e.repeat && k === 'a') ACT.leftSmall(); else if (!e.repeat && k === 'p') ACT.rightMain(e); else if (!e.repeat && k === 'l') ACT.rightSmall();
  else if (k === 'arrowup') { setPower(input.power + 20); e.preventDefault(); } else if (k === 'arrowdown') { setPower(input.power - 20); e.preventDefault(); }
  else if (k === 'arrowright') { setGrade(input.grade + 1); e.preventDefault(); } else if (k === 'arrowleft') { setGrade(input.grade - 1); e.preventDefault(); }
  else if (k === 'c') setPower(0);
  else if (['1', '2', '3', '4'].includes(k)) setPosture(['tops', 'hoods', 'drops', 'standing'][+k - 1]);
});
document.addEventListener('keyup', e => { if (e.code === 'Space') held.space = false; const k = e.key.toLowerCase(); if (k === 'f') held.F = false; if (k === 'r') held.Rr = false; });
window.addEventListener('blur', () => { held.L = held.R = held.F = held.Rr = held.space = false; });

/* ---------- main loop ---------- */
let last = performance.now(), acc = 0, slow = 0, lastTop = 0;
function ramp(cur, on, dt) { return clamp(cur + (on ? 1.5 : -5) * dt, 0, 1); }
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!paused) {
    clock += dt;
    const lf = input.layout === 'leftFront';
    const fOn = held.F || (lf ? held.L : held.R), rOn = held.Rr || (lf ? held.R : held.L);
    const blocked = input.posture === 'tops' && (fOn || rOn || held.space);
    if (blocked && !flash.msg) toast('Hands on the tops: you can’t reach the brake levers. Press 2 for the hoods.');
    press.front = ramp(press.front, fOn && !blocked, dt); press.rear = ramp(press.rear, rOn && !blocked, dt); press.both = ramp(press.both, held.space && !blocked, dt);
    lever.front = Math.max(press.front, 0.5 * press.both);
    lever.rear = Math.max(press.rear, press.both > 0.02 ? 0.18 * (1 - press.both) + 0.05 * press.both : 0);
    acc += dt;
    while (acc >= 0.01) {
      acc -= 0.01;
      state = L.step(state, { power: input.power, grade: input.grade, posture: input.posture, mu: input.mu, front: lever.front, rear: lever.rear }, 0.01);
      for (const e of state.events) {
        lessonEvent(e);
        if (e.type === 'shiftDone') { const g = e.which === 'rear' ? B.cogs[state.cogIdx] + 'T cog' : B.rings[state.ringIdx] + 'T ring'; log(`${e.which === 'rear' ? 'Rear' : 'Front'}: chain now on the ${g}${e.quality === 'clean' ? ' (clean)' : ' (crunchy, too much force)'}`, e.quality === 'clean' ? 'good' : 'bad'); if (e.quality !== 'clean') mark('crunch', 2.5); }
        else if (e.type === 'drop') { log('The chain fell off the chainring! A front shift under heavy force can do that.', 'bad'); }
        else if (e.type === 'lock') mark(e.wheel === 'front' ? 'lockF' : 'lockR', 0.6);
        else if (e.type === 'endo') mark('endo', 0.6);
        else if (e.type === 'stop') log(`Stopped from ${f1(e.v0 * 3.6)} km/h in ${f1(e.d)} m, peak ${f1(e.peak / 9.81)} g${e.lock ? ', wheel locked' : ''}${e.endo ? ', rear wheel lifted' : ''}.`, e.lock || e.endo ? 'bad' : 'good');
      }
    }
    lessonTick(dt);
  }
  render(dt); animVB(dt);
  if (now - lastTop > 100) {
    lastTop = now; updateHUD(); chips(); updateCoach(); updateBars();
    const mb = $('#mathBox'); if (mb && !$('#p-gears').hidden) { const key = `${state.ringIdx}${state.cogIdx}${Math.round(state.cadence / 3)}`; if (cache.math !== key) { cache.math = key; mb.innerHTML = mathHTML(); } }
    const lp = $('#p-lessons'); if (!lp.hidden) { const key = LES.map(l => l.done + '' + Math.floor(l.p)).join(); if (cache.les !== key) { cache.les = key; drawLessons(); } }
  }
}
const foot = document.querySelector('footer p'); if (foot) $('#p-coach').insertAdjacentHTML('beforeend', '<h3>About this model</h3><p class="note">' + foot.innerHTML + '</p>');
setLayout(); setPower(0); setGrade(0);
window.__app = { get state() { return state; }, input, shift, setPower, setGrade, setPosture, held, LES };
requestAnimationFrame(frame);
})();
